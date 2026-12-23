import { z } from "zod";
import Project from "../models/Project.js";
import Proposal from "../models/Proposal.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createNotification } from "../utils/notify.js";
import { logAuditEvent } from "../utils/auditLogger.js";

export const proposalSchema = z.object({
  coverLetter: z.string().min(15).max(3000),
  bidAmount: z.coerce.number().min(10).max(1000000),
  deliveryDays: z.coerce.number().min(1).max(365),
});

export const submitProposal = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.projectId);
  if (!project) return res.status(404).json({ message: "Project not found" });
  if (project.status !== "open") {
    return res.status(400).json({ message: "Proposals are only accepted for open projects" });
  }

  const existing = await Proposal.findOne({
    project: project._id,
    freelancer: req.user._id,
  });
  if (existing) {
    return res.status(409).json({ message: "You already submitted a proposal for this project" });
  }

  const proposal = await Proposal.create({
    project: project._id,
    freelancer: req.user._id,
    ...req.body,
  });

  await createNotification({
    user: project.client,
    type: "proposal",
    title: "New Proposal Received",
    message: `${req.user.name} bid $${proposal.bidAmount} on '${project.title}'.`,
    link: `/projects/${project._id}`,
  });

  await logAuditEvent({
    actor: req.user,
    action: "PROPOSAL_SUBMITTED",
    targetType: "Proposal",
    targetId: proposal._id,
    summary: `${req.user.name} submitted a $${proposal.bidAmount} bid on '${project.title}'`,
  });

  const populated = await proposal.populate("freelancer", "name headline avatar ratingAverage skills hourlyRate");
  res.status(201).json({ proposal: populated });
});

export const getProjectProposals = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.projectId);
  if (!project) return res.status(404).json({ message: "Project not found" });

  const isClientOrAdmin =
    req.user.role === "admin" || project.client.toString() === req.user._id.toString();

  const filter = isClientOrAdmin
    ? { project: project._id }
    : { project: project._id, freelancer: req.user._id };

  const proposals = await Proposal.find(filter)
    .populate("freelancer", "name headline avatar ratingAverage skills hourlyRate isVerified")
    .sort({ createdAt: -1 });

  res.json({ proposals });
});

export const getMyProposals = asyncHandler(async (req, res) => {
  const proposals = await Proposal.find({ freelancer: req.user._id })
    .populate("project", "title budget status category client")
    .sort({ createdAt: -1 });

  res.json({ proposals });
});

export const acceptProposal = asyncHandler(async (req, res) => {
  const proposal = await Proposal.findById(req.params.proposalId).populate("project");
  if (!proposal) return res.status(404).json({ message: "Proposal not found" });

  const project = proposal.project;
  if (project.client.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    return res.status(403).json({ message: "Only the project client can accept proposals" });
  }
  if (project.status !== "open") {
    return res.status(400).json({ message: "Project is no longer open" });
  }

  proposal.status = "accepted";
  await proposal.save();

  await Proposal.updateMany(
    { project: project._id, _id: { $ne: proposal._id }, status: "pending" },
    { status: "rejected" }
  );

  project.freelancer = proposal.freelancer;
  project.acceptedProposal = proposal._id;
  project.budget = proposal.bidAmount;
  project.status = "in_progress";
  await project.save();

  await createNotification({
    user: proposal.freelancer,
    type: "proposal",
    title: "Proposal Accepted!",
    message: `Your $${proposal.bidAmount} proposal for '${project.title}' was accepted.`,
    link: `/projects/${project._id}`,
  });

  await logAuditEvent({
    actor: req.user,
    action: "PROPOSAL_ACCEPTED",
    targetType: "Project",
    targetId: project._id,
    summary: `${req.user.name} accepted proposal ($${proposal.bidAmount}) for '${project.title}'`,
  });

  res.json({ proposal, project });
});
