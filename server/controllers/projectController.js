import { z } from "zod";
import Project from "../models/Project.js";
import Proposal from "../models/Proposal.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { logAuditEvent } from "../utils/auditLogger.js";
import { createNotification } from "../utils/notify.js";

export const createProjectSchema = z.object({
  title: z.string().min(4).max(140),
  description: z.string().min(15).max(5000),
  category: z.enum([
    "Full-Stack Web",
    "AI & Data",
    "Mobile Apps",
    "UI/UX Design",
    "Cloud & DevOps",
    "API & Backend",
  ]),
  skillsRequired: z.array(z.string()).default([]),
  budget: z.coerce.number().min(10).max(1000000),
  timelineDays: z.coerce.number().min(1).max(365).default(14),
});

export const listProjects = asyncHandler(async (req, res) => {
  const { category, status = "open", search, minBudget, maxBudget } = req.query;
  const filter = { moderationStatus: { $ne: "removed" } };

  if (status && status !== "all") filter.status = status;
  if (category && category !== "all") filter.category = category;
  if (minBudget || maxBudget) {
    filter.budget = {};
    if (minBudget) filter.budget.$gte = Number(minBudget);
    if (maxBudget) filter.budget.$lte = Number(maxBudget);
  }
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
      { skillsRequired: { $regex: search, $options: "i" } },
    ];
  }

  const projects = await Project.find(filter)
    .populate("client", "name headline avatar ratingAverage isVerified")
    .populate("freelancer", "name headline avatar ratingAverage")
    .sort({ createdAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);
  const proposalCounts = await Proposal.aggregate([
    { $match: { project: { $in: projectIds } } },
    { $group: { _id: "$project", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(proposalCounts.map((c) => [c._id.toString(), c.count]));

  res.json({
    projects: projects.map((p) => ({
      ...p,
      proposalCount: countMap.get(p._id.toString()) || 0,
    })),
  });
});

export const getMyProjects = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const filter =
    req.user.role === "client"
      ? { client: userId }
      : req.user.role === "freelancer"
      ? { freelancer: userId }
      : {};

  const projects = await Project.find(filter)
    .populate("client", "name headline avatar ratingAverage")
    .populate("freelancer", "name headline avatar ratingAverage")
    .sort({ updatedAt: -1 });

  res.json({ projects });
});

export const getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate("client", "name email headline avatar ratingAverage isVerified")
    .populate("freelancer", "name email headline avatar ratingAverage isVerified");

  if (!project || project.moderationStatus === "removed") {
    return res.status(404).json({ message: "Project not found" });
  }

  res.json({ project });
});

export const createProject = asyncHandler(async (req, res) => {
  const project = await Project.create({
    ...req.body,
    client: req.user._id,
  });

  const populated = await project.populate("client", "name headline avatar ratingAverage");

  await logAuditEvent({
    actor: req.user,
    action: "PROJECT_CREATED",
    targetType: "Project",
    targetId: project._id,
    summary: `${req.user.name} posted '${project.title}' ($${project.budget})`,
  });

  res.status(201).json({ project: populated });
});

export const updateProjectStatus = asyncHandler(async (req, res) => {
  const { status, disputeReason } = req.body;
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });

  const userId = req.user._id.toString();
  const isMember =
    req.user.role === "admin" ||
    project.client.toString() === userId ||
    project.freelancer?.toString() === userId;

  if (!isMember) {
    return res.status(403).json({ message: "Not authorized to update this project" });
  }

  const allowedStatuses = ["open", "in_progress", "in_review", "completed", "disputed", "cancelled"];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: "Invalid project status" });
  }

  project.status = status;
  if (status === "completed") project.completedAt = new Date();
  if (status === "disputed") {
    project.disputeReason = disputeReason || "Flagged by workspace member";
    project.moderationStatus = "flagged";
  }
  await project.save();

  const otherParty = project.client.toString() === userId ? project.freelancer : project.client;
  if (otherParty) {
    await createNotification({
      user: otherParty,
      type: "project",
      title: `Project Status Updated`,
      message: `'${project.title}' is now ${status.replace("_", " ")}.`,
      link: `/projects/${project._id}`,
    });
  }

  await logAuditEvent({
    actor: req.user,
    action: status === "disputed" ? "PROJECT_DISPUTED" : "PROJECT_STATUS_UPDATED",
    targetType: "Project",
    targetId: project._id,
    summary: `${req.user.name} updated '${project.title}' to ${status}`,
  });

  res.json({ project });
});
