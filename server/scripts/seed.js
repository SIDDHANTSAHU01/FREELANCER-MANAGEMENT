import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Project from "../models/Project.js";
import Proposal from "../models/Proposal.js";
import Task from "../models/Task.js";
import Invoice from "../models/Invoice.js";
import Review from "../models/Review.js";
import Post from "../models/Post.js";
import Notification from "../models/Notification.js";
import AuditLog from "../models/AuditLog.js";
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";

dotenv.config();

const monthsAgo = (m, day = 12) => {
  const d = new Date();
  d.setMonth(d.getMonth() - m);
  d.setDate(day);
  return d;
};

export const seedDatabase = async () => {
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Proposal.deleteMany({}),
    Task.deleteMany({}),
    Invoice.deleteMany({}),
    Review.deleteMany({}),
    Post.deleteMany({}),
    Notification.deleteMany({}),
    AuditLog.deleteMany({}),
    Message.deleteMany({}),
    Conversation.deleteMany({}),
  ]);

  const admin = await User.create({
    name: "Marcus Sterling",
    email: "admin@talentbridge.dev",
    password: "Password123!",
    role: "admin",
    headline: "Platform Operations & Trust Lead",
    bio: "Oversees platform governance, dispute resolution, and real-time marketplace health.",
    skills: ["Operations", "Risk", "Analytics", "Compliance"],
    location: "San Francisco, CA",
    isVerified: true,
    createdAt: monthsAgo(6, 1),
  });

  const client1 = await User.create({
    name: "Elena Vance",
    email: "client@talentbridge.dev",
    password: "Password123!",
    role: "client",
    headline: "VP of Product @ NovaFlow Cloud",
    bio: "Building developer observability and fintech automation products. Always looking for senior full-stack and ML engineers.",
    skills: ["Product Strategy", "FinTech", "SaaS", "System Design"],
    location: "New York, NY",
    isVerified: true,
    ratingAverage: 4.9,
    ratingCount: 4,
    experiences: [
      {
        role: "VP of Product",
        company: "NovaFlow Cloud",
        period: "2022 - Present",
        summary: "Scaling B2B workflow automation from $1M to $12M ARR.",
      },
    ],
    createdAt: monthsAgo(5, 3),
  });

  const client2 = await User.create({
    name: "Liam O'Connor",
    email: "liam@orbitlabs.io",
    password: "Password123!",
    role: "client",
    headline: "Founder @ OrbitLabs",
    bio: "Seed-stage AI startup shipping multimodal analytics tools.",
    skills: ["AI Products", "Growth", "Cloud Architecture"],
    location: "Austin, TX",
    isVerified: true,
    ratingAverage: 4.7,
    ratingCount: 2,
    createdAt: monthsAgo(4, 5),
  });

  const freelancer1 = await User.create({
    name: "Arjun Mehta",
    email: "freelancer@talentbridge.dev",
    password: "Password123!",
    role: "freelancer",
    headline: "Senior Full-Stack MERN & Real-Time Systems Engineer",
    bio: "6+ years shipping production React, Node.js, MongoDB, WebSocket, and Stripe billing architectures with 99.9% uptime.",
    skills: ["React", "Node.js", "MongoDB", "Express", "Socket.IO", "Stripe", "Tailwind CSS"],
    hourlyRate: 85,
    location: "Bengaluru / Remote",
    isVerified: true,
    ratingAverage: 4.95,
    ratingCount: 6,
    experiences: [
      {
        role: "Lead Full-Stack Consultant",
        company: "Independent Studio",
        period: "2023 - Present",
        summary: "Delivered 14 end-to-end SaaS marketplaces and real-time analytics portals.",
      },
      {
        role: "Software Engineer II",
        company: "FinStack Technologies",
        period: "2020 - 2023",
        summary: "Built low-latency payment reconciliation pipelines and React dashboards.",
      },
    ],
    education: [
      {
        degree: "B.Tech in Computer Science",
        institution: "National Institute of Technology",
        year: "2020",
      },
    ],
    createdAt: monthsAgo(5, 4),
  });

  const freelancer2 = await User.create({
    name: "Sofia Chen",
    email: "sofia@designcraft.dev",
    password: "Password123!",
    role: "freelancer",
    headline: "Product Designer & Design Systems Architect",
    bio: "Crafting clean, accessible SaaS dashboards and component libraries.",
    skills: ["UI/UX", "Figma", "React", "Tailwind CSS", "Design Systems"],
    hourlyRate: 75,
    location: "Toronto, Canada",
    isVerified: true,
    ratingAverage: 4.8,
    ratingCount: 3,
    createdAt: monthsAgo(4, 10),
  });

  // Connect users
  client1.connections = [freelancer1._id, freelancer2._id];
  freelancer1.connections = [client1._id, client2._id, freelancer2._id];
  await Promise.all([client1.save(), freelancer1.save()]);

  // Projects across 5 months for rich analytics
  const p1 = await Project.create({
    title: "Real-Time FinTech Telemetry & Billing Portal",
    description:
      "Build a multi-tenant MERN billing portal with live Socket.IO usage meters, Stripe webhook reconciliation, and role-based audit trails.",
    category: "Full-Stack Web",
    skillsRequired: ["React", "Node.js", "MongoDB", "Socket.IO", "Stripe"],
    budget: 4200,
    timelineDays: 21,
    status: "completed",
    client: client1._id,
    freelancer: freelancer1._id,
    createdAt: monthsAgo(4, 8),
    completedAt: monthsAgo(3, 18),
  });

  const p2 = await Project.create({
    title: "AI Customer Support Triage Dashboard",
    description:
      "Create an interactive triage workbench with live ticket clustering, SLA breach alerts, and role-based supervisor analytics.",
    category: "AI & Data",
    skillsRequired: ["React", "Node.js", "MongoDB", "Analytics"],
    budget: 3400,
    timelineDays: 18,
    status: "completed",
    client: client2._id,
    freelancer: freelancer1._id,
    createdAt: monthsAgo(3, 4),
    completedAt: monthsAgo(2, 15),
  });

  const p3 = await Project.create({
    title: "Enterprise Design System & Component Kit",
    description:
      "Unify 40+ React + Tailwind UI primitives with WCAG AA contrast compliance and interactive token documentation.",
    category: "UI/UX Design",
    skillsRequired: ["React", "Tailwind CSS", "Figma", "Design Systems"],
    budget: 2600,
    timelineDays: 14,
    status: "completed",
    client: client1._id,
    freelancer: freelancer2._id,
    createdAt: monthsAgo(2, 6),
    completedAt: monthsAgo(1, 20),
  });

  const p4 = await Project.create({
    title: "Multi-Region Webhook & Notification Engine",
    description:
      "Design an idempotent webhook delivery service with retry backoff, live delivery logs, and admin health monitoring.",
    category: "API & Backend",
    skillsRequired: ["Node.js", "Express", "MongoDB", "Socket.IO"],
    budget: 3800,
    timelineDays: 16,
    status: "in_progress",
    client: client1._id,
    freelancer: freelancer1._id,
    createdAt: monthsAgo(1, 3),
  });

  const p5 = await Project.create({
    title: "Kubernetes Cost Optimization & Cloud Observatory",
    description:
      "Build a cloud telemetry dashboard tracking cluster idle spend, pod autoscaling efficiency, and weekly executive reports.",
    category: "Cloud & DevOps",
    skillsRequired: ["React", "Node.js", "Docker", "AWS"],
    budget: 4500,
    timelineDays: 25,
    status: "open",
    client: client1._id,
    createdAt: monthsAgo(0, 6),
  });

  const p6 = await Project.create({
    title: "Cross-Platform Mobile Field Inspection App",
    description:
      "Offline-first React Native + Node.js API sync engine for engineering site inspections with photo uploads.",
    category: "Mobile Apps",
    skillsRequired: ["React Native", "Node.js", "MongoDB", "REST API"],
    budget: 5200,
    timelineDays: 30,
    status: "open",
    client: client2._id,
    createdAt: monthsAgo(0, 8),
  });

  const p7 = await Project.create({
    title: "Vendor Escrow Dispute Resolution Module",
    description:
      "Milestone arbitration workflow allowing clients and freelancers to submit evidence before admin sign-off.",
    category: "Full-Stack Web",
    skillsRequired: ["MERN", "Stripe", "RBAC"],
    budget: 2900,
    timelineDays: 12,
    status: "disputed",
    disputeReason: "Scope change requested mid-sprint on milestone #2.",
    moderationStatus: "flagged",
    client: client2._id,
    freelancer: freelancer2._id,
    createdAt: monthsAgo(0, 4),
  });

  // Proposals
  const prop1 = await Proposal.create({
    project: p1._id,
    freelancer: freelancer1._id,
    coverLetter: "I have built 4 Stripe + Socket.IO billing portals; can deliver in 21 days with full test coverage.",
    bidAmount: 4200,
    deliveryDays: 21,
    status: "accepted",
    createdAt: monthsAgo(4, 9),
  });
  p1.acceptedProposal = prop1._id;
  await p1.save();

  const prop2 = await Proposal.create({
    project: p2._id,
    freelancer: freelancer1._id,
    coverLetter: "Ready to implement real-time SLA metrics and clean triage queues.",
    bidAmount: 3400,
    deliveryDays: 18,
    status: "accepted",
    createdAt: monthsAgo(3, 5),
  });
  p2.acceptedProposal = prop2._id;
  await p2.save();

  const prop3 = await Proposal.create({
    project: p4._id,
    freelancer: freelancer1._id,
    coverLetter: "Will architect idempotent retries, dead-letter queue visibility, and live admin socket streams.",
    bidAmount: 3800,
    deliveryDays: 16,
    status: "accepted",
    createdAt: monthsAgo(1, 4),
  });
  p4.acceptedProposal = prop3._id;
  await p4.save();

  await Proposal.create({
    project: p5._id,
    freelancer: freelancer1._id,
    coverLetter: "Happy to build the telemetry backend and interactive Recharts/SVG spend breakdowns.",
    bidAmount: 4300,
    deliveryDays: 22,
    status: "pending",
    createdAt: monthsAgo(0, 7),
  });

  await Proposal.create({
    project: p5._id,
    freelancer: freelancer2._id,
    coverLetter: "Can pair on the executive dashboard UX and responsive chart system.",
    bidAmount: 4100,
    deliveryDays: 24,
    status: "pending",
    createdAt: monthsAgo(0, 7),
  });

  // Tasks for active project p4
  await Task.insertMany([
    {
      project: p4._id,
      title: "Design idempotent webhook signature verifier",
      description: "Implement HMAC-SHA256 verification and replay window protection.",
      status: "done",
      priority: "high",
      createdBy: freelancer1._id,
      completedAt: monthsAgo(0, 5),
    },
    {
      project: p4._id,
      title: "Build exponential backoff retry worker",
      description: "Retry failed webhook deliveries up to 5 times with jitter.",
      status: "review",
      priority: "high",
      createdBy: freelancer1._id,
    },
    {
      project: p4._id,
      title: "Real-time Socket.IO delivery stream UI",
      description: "Stream live HTTP status codes into the workspace monitor.",
      status: "in_progress",
      priority: "medium",
      createdBy: freelancer1._id,
    },
    {
      project: p4._id,
      title: "Export audit CSV & SLA compliance summary",
      description: "Generate downloadable weekly compliance report.",
      status: "todo",
      priority: "low",
      createdBy: client1._id,
    },
  ]);

  // Invoices across months for rich revenue analytics
  await Invoice.insertMany([
    {
      invoiceNumber: "INV-2026-1001",
      project: p1._id,
      freelancer: freelancer1._id,
      client: client1._id,
      title: "Milestone 1 - Core Billing Architecture",
      amount: 2100,
      platformFee: 105,
      netAmount: 1995,
      status: "paid",
      paymentMethod: "stripe",
      paidAt: monthsAgo(4, 22),
      createdAt: monthsAgo(4, 20),
    },
    {
      invoiceNumber: "INV-2026-1002",
      project: p1._id,
      freelancer: freelancer1._id,
      client: client1._id,
      title: "Milestone 2 - Socket Telemetry & Production Launch",
      amount: 2100,
      platformFee: 105,
      netAmount: 1995,
      status: "paid",
      paymentMethod: "stripe",
      paidAt: monthsAgo(3, 18),
      createdAt: monthsAgo(3, 16),
    },
    {
      invoiceNumber: "INV-2026-1003",
      project: p2._id,
      freelancer: freelancer1._id,
      client: client2._id,
      title: "Full Delivery - AI Triage Workbench",
      amount: 3400,
      platformFee: 170,
      netAmount: 3230,
      status: "paid",
      paymentMethod: "demo_checkout",
      paidAt: monthsAgo(2, 15),
      createdAt: monthsAgo(2, 14),
    },
    {
      invoiceNumber: "INV-2026-1004",
      project: p3._id,
      freelancer: freelancer2._id,
      client: client1._id,
      title: "Design System Kit & Documentation",
      amount: 2600,
      platformFee: 130,
      netAmount: 2470,
      status: "paid",
      paymentMethod: "stripe",
      paidAt: monthsAgo(1, 20),
      createdAt: monthsAgo(1, 18),
    },
    {
      invoiceNumber: "INV-2026-1005",
      project: p4._id,
      freelancer: freelancer1._id,
      client: client1._id,
      title: "Milestone 1 - Webhook Engine Core",
      amount: 1900,
      platformFee: 95,
      netAmount: 1805,
      status: "paid",
      paymentMethod: "demo_checkout",
      paidAt: monthsAgo(0, 9),
      createdAt: monthsAgo(0, 8),
    },
    {
      invoiceNumber: "INV-2026-1006",
      project: p4._id,
      freelancer: freelancer1._id,
      client: client1._id,
      title: "Milestone 2 - Live Delivery Monitor",
      amount: 1900,
      platformFee: 95,
      netAmount: 1805,
      status: "pending",
      paymentMethod: "demo_checkout",
      createdAt: monthsAgo(0, 12),
    },
  ]);

  // Reviews
  await Review.create({
    project: p1._id,
    reviewer: client1._id,
    reviewee: freelancer1._id,
    rating: 5,
    comment: "Exceptional engineering rigor. Delivered real-time billing telemetry ahead of schedule.",
  });
  await Review.create({
    project: p2._id,
    reviewer: client2._id,
    reviewee: freelancer1._id,
    rating: 5,
    comment: "Clean API architecture and super responsive communication throughout the sprint.",
  });

  // Social Feed Posts
  await Post.insertMany([
    {
      author: freelancer1._id,
      postType: "showcase",
      content:
        "Just shipped an idempotent Stripe + Socket.IO billing workspace with live analytics and RBAC audit trails. Happy to collaborate on high-throughput MERN architectures!",
      tags: ["MERN", "SocketIO", "Stripe", "Architecture"],
      likes: [client1._id, client2._id, freelancer2._id],
      comments: [
        {
          author: client1._id,
          text: "The live telemetry metrics made our finance team's week!",
        },
      ],
    },
    {
      author: client1._id,
      postType: "hiring",
      content:
        "We're hiring a Cloud & DevOps specialist on TalentBridge for our Kubernetes Cost Observatory project ($4,500 budget). Check out the Marketplace!",
      tags: ["Hiring", "Kubernetes", "DevOps"],
      likes: [freelancer1._id],
    },
  ]);

  // Conversation & Direct Messages
  const convo = await Conversation.create({
    participants: [client1._id, freelancer1._id],
    lastMessage: "Looks great — let's review Milestone 2 tomorrow morning!",
    lastMessageAt: new Date(),
  });
  await Message.insertMany([
    {
      messageType: "direct",
      conversation: convo._id,
      sender: client1._id,
      content: "Hey Arjun, how is the webhook retry worker looking?",
      readBy: [client1._id, freelancer1._id],
    },
    {
      messageType: "direct",
      conversation: convo._id,
      sender: freelancer1._id,
      content: "Retry backoff is in review now and live delivery logs are streaming via Socket.IO.",
      readBy: [client1._id, freelancer1._id],
    },
    {
      messageType: "direct",
      conversation: convo._id,
      sender: client1._id,
      content: "Looks great — let's review Milestone 2 tomorrow morning!",
      readBy: [client1._id],
    },
  ]);

  await Message.create({
    messageType: "project",
    project: p4._id,
    sender: freelancer1._id,
    content: "Uploaded the HMAC verification tests and moved task #1 to Done.",
    readBy: [freelancer1._id],
  });

  // Notifications
  await Notification.insertMany([
    {
      user: client1._id,
      type: "proposal",
      title: "New Proposal Received",
      message: "Arjun Mehta submitted a $4,300 proposal for Kubernetes Cost Observatory.",
      link: `/projects/${p5._id}`,
    },
    {
      user: freelancer1._id,
      type: "payment",
      title: "Invoice Paid",
      message: "Elena Vance paid INV-2026-1005 ($1,900.00).",
      link: `/projects/${p4._id}`,
    },
    {
      user: admin._id,
      type: "system",
      title: "Dispute Flagged",
      message: "Project 'Vendor Escrow Dispute Resolution Module' requires admin review.",
      link: "/admin",
    },
  ]);

  // Audit Logs
  await AuditLog.insertMany([
    {
      actor: client1._id,
      actorRole: "client",
      action: "PROJECT_CREATED",
      targetType: "Project",
      targetId: p5._id.toString(),
      summary: "Elena Vance posted 'Kubernetes Cost Optimization & Cloud Observatory' ($4,500)",
    },
    {
      actor: freelancer1._id,
      actorRole: "freelancer",
      action: "PROPOSAL_SUBMITTED",
      targetType: "Proposal",
      targetId: p5._id.toString(),
      summary: "Arjun Mehta submitted a $4,300 bid on Kubernetes Cost Observatory",
    },
    {
      actor: client2._id,
      actorRole: "client",
      action: "PROJECT_DISPUTED",
      targetType: "Project",
      targetId: p7._id.toString(),
      summary: "Liam O'Connor flagged a dispute on Vendor Escrow Dispute Resolution Module",
    },
    {
      actor: admin._id,
      actorRole: "admin",
      action: "USER_VERIFIED",
      targetType: "User",
      targetId: freelancer1._id.toString(),
      summary: "Admin verified Arjun Mehta's identity & engineering credentials",
    },
  ]);

  console.log("[Seed] TalentBridge database seeded successfully.");
  console.log("Demo Accounts (Password: Password123!):");
  console.log("  Admin:      admin@talentbridge.dev");
  console.log("  Client:     client@talentbridge.dev");
  console.log("  Freelancer: freelancer@talentbridge.dev");
};

const isDirectRun = process.argv[1] && process.argv[1].endsWith("seed.js");
if (isDirectRun) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => mongoose.connection.close())
    .catch((err) => {
      console.error("[Seed] Error:", err);
      process.exit(1);
    });
}
