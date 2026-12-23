import { z } from "zod";
import Project from "../models/Project.js";
import Invoice from "../models/Invoice.js";
import { stripeClient, isStripeConfigured } from "../config/stripe.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createNotification } from "../utils/notify.js";
import { logAuditEvent } from "../utils/auditLogger.js";
import { emitToAdmins, emitToProject } from "../socket.js";

export const createInvoiceSchema = z.object({
  title: z.string().min(3).max(160),
  amount: z.coerce.number().min(10).max(500000),
});

const markInvoiceAsPaid = async (invoice, method = "demo_checkout") => {
  if (invoice.status === "paid") return invoice;
  invoice.status = "paid";
  invoice.paymentMethod = method;
  invoice.paidAt = new Date();
  await invoice.save();

  const project = await Project.findById(invoice.project);
  if (project) {
    emitToProject(project._id, "workspace:invoicePaid", invoice);
  }

  await createNotification({
    user: invoice.freelancer,
    type: "payment",
    title: "Payment Confirmed",
    message: `Invoice ${invoice.invoiceNumber} ($${invoice.amount}) has been paid.`,
    link: `/projects/${invoice.project}`,
  });

  await logAuditEvent({
    actor: invoice.client,
    actorRole: "client",
    action: "INVOICE_PAID",
    targetType: "Invoice",
    targetId: invoice._id,
    summary: `Invoice ${invoice.invoiceNumber} paid ($${invoice.amount}) via ${method}`,
    metadata: { amount: invoice.amount, platformFee: invoice.platformFee },
  });

  emitToAdmins("analytics:revenue", {
    amount: invoice.amount,
    platformFee: invoice.platformFee,
    timestamp: new Date().toISOString(),
  });

  return invoice;
};

export const getProjectInvoices = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.projectId);
  if (!project) return res.status(404).json({ message: "Project not found" });

  const uid = req.user._id.toString();
  if (
    req.user.role !== "admin" &&
    project.client.toString() !== uid &&
    project.freelancer?.toString() !== uid
  ) {
    return res.status(403).json({ message: "Access denied" });
  }

  const invoices = await Invoice.find({ project: project._id })
    .populate("freelancer", "name email")
    .populate("client", "name email")
    .sort({ createdAt: -1 });

  res.json({ invoices, stripeEnabled: isStripeConfigured });
});

export const getMyInvoices = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === "admin"
      ? {}
      : { $or: [{ freelancer: req.user._id }, { client: req.user._id }] };

  const invoices = await Invoice.find(filter)
    .populate("project", "title status")
    .populate("freelancer", "name email")
    .populate("client", "name email")
    .sort({ createdAt: -1 });

  res.json({ invoices });
});

export const createInvoice = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.projectId);
  if (!project) return res.status(404).json({ message: "Project not found" });

  if (!project.freelancer || project.freelancer.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Only the assigned freelancer can issue invoices" });
  }

  const amount = Number(req.body.amount);
  const platformFee = Number((amount * 0.05).toFixed(2));
  const netAmount = Number((amount - platformFee).toFixed(2));
  const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const invoice = await Invoice.create({
    invoiceNumber,
    project: project._id,
    freelancer: req.user._id,
    client: project.client,
    title: req.body.title,
    amount,
    platformFee,
    netAmount,
  });

  await createNotification({
    user: project.client,
    type: "payment",
    title: "New Invoice Issued",
    message: `${req.user.name} issued ${invoiceNumber} for $${amount} on '${project.title}'.`,
    link: `/projects/${project._id}`,
  });

  await logAuditEvent({
    actor: req.user,
    action: "INVOICE_CREATED",
    targetType: "Invoice",
    targetId: invoice._id,
    summary: `${req.user.name} generated ${invoiceNumber} ($${amount})`,
  });

  res.status(201).json({ invoice });
});

export const payInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.invoiceId).populate("project", "title");
  if (!invoice) return res.status(404).json({ message: "Invoice not found" });

  if (invoice.client.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    return res.status(403).json({ message: "Only the project client can pay this invoice" });
  }
  if (invoice.status === "paid") {
    return res.status(400).json({ message: "Invoice is already paid" });
  }

  if (isStripeConfigured && req.body?.mode !== "demo") {
    const clientOrigin = process.env.CLIENT_URL || "http://localhost:5173";
    const session = await stripeClient.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${invoice.invoiceNumber}: ${invoice.title}`,
              description: `Project: ${invoice.project?.title || "Freelance Milestone"}`,
            },
            unit_amount: Math.round(invoice.amount * 100),
          },
          quantity: 1,
        },
      ],
      metadata: { invoiceId: invoice._id.toString() },
      success_url: `${clientOrigin}/projects/${invoice.project._id}?payment=success`,
      cancel_url: `${clientOrigin}/projects/${invoice.project._id}?payment=cancelled`,
    });

    invoice.stripeSessionId = session.id;
    await invoice.save();
    return res.json({ mode: "stripe", checkoutUrl: session.url });
  }

  const paid = await markInvoiceAsPaid(invoice, "demo_checkout");
  return res.json({ mode: "demo", invoice: paid, message: "Demo Escrow payment confirmed!" });
});

export const handleStripeWebhook = async (req, res) => {
  if (!isStripeConfigured || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(200).json({ received: true, demo: true });
  }
  const sig = req.headers["stripe-signature"];
  let event;
  try {
    event = stripeClient.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const invoiceId = session.metadata?.invoiceId;
    if (invoiceId) {
      const invoice = await Invoice.findById(invoiceId);
      if (invoice) await markInvoiceAsPaid(invoice, "stripe");
    }
  }
  res.json({ received: true });
};
