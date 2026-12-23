import { z } from "zod";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Deliverable from "../models/Deliverable.js";
import Message from "../models/Message.js";
import Review from "../models/Review.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { persistUploadedFile } from "../config/storage.js";
import { emitToProject } from "../socket.js";
import { createNotification } from "../utils/notify.js";
import { logAuditEvent } from "../utils/auditLogger.js";

const ensureProjectAccess = async (projectId, user) => {
  const project = await Project.findById(projectId);
  if (!project) return { error: { status: 404, message: "Project not found" } };
  const uid = user._id.toString();
  const allowed =
    user.role === "admin" ||
    project.client.toString() === uid ||
    project.freelancer?.toString() === uid;
  if (!allowed) return { error: { status: 403, message: "Private workspace access denied" } };
  return { project };
};

export const taskSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(1000).optional().default(""),
  status: z.enum(["todo", "in_progress", "review", "done"]).optional().default("todo"),
  priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
});

export const getTasks = asyncHandler(async (req, res) => {
  const { error } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  const tasks = await Task.find({ project: req.params.projectId })
    .populate("createdBy", "name role")
    .sort({ createdAt: -1 });
  res.json({ tasks });
});

export const createTask = asyncHandler(async (req, res) => {
  const { error, project } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  const task = await Task.create({
    project: project._id,
    createdBy: req.user._id,
    ...req.body,
    ...(req.body.status === "done" && { completedAt: new Date() }),
  });

  const populated = await task.populate("createdBy", "name role");
  emitToProject(project._id, "workspace:taskUpdated", { action: "created", task: populated });
  res.status(201).json({ task: populated });
});

export const updateTask = asyncHandler(async (req, res) => {
  const { error, project } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  const task = await Task.findOne({ _id: req.params.taskId, project: project._id });
  if (!task) return res.status(404).json({ message: "Task not found" });

  const { title, description, status, priority } = req.body;
  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (priority !== undefined) task.priority = priority;
  if (status !== undefined) {
    task.status = status;
    task.completedAt = status === "done" ? new Date() : null;
  }
  await task.save();

  const populated = await task.populate("createdBy", "name role");
  emitToProject(project._id, "workspace:taskUpdated", { action: "updated", task: populated });
  res.json({ task: populated });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const { error, project } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  const deleted = await Task.findOneAndDelete({ _id: req.params.taskId, project: project._id });
  if (!deleted) return res.status(404).json({ message: "Task not found" });

  emitToProject(project._id, "workspace:taskUpdated", { action: "deleted", taskId: req.params.taskId });
  res.json({ message: "Task deleted" });
});

export const getDeliverables = asyncHandler(async (req, res) => {
  const { error } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  const deliverables = await Deliverable.find({ project: req.params.projectId })
    .populate("uploadedBy", "name role avatar")
    .sort({ createdAt: -1 });
  res.json({ deliverables });
});

export const uploadDeliverable = asyncHandler(async (req, res) => {
  const { error, project } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  if (!req.file) {
    return res.status(400).json({ message: "Please attach a deliverable file" });
  }

  const stored = await persistUploadedFile(req.file, "talentbridge-deliverables");
  const deliverable = await Deliverable.create({
    project: project._id,
    uploadedBy: req.user._id,
    title: req.body.title || req.file.originalname,
    notes: req.body.notes || "",
    fileUrl: stored.url,
    fileName: req.file.originalname,
    storage: stored.storage,
  });

  const populated = await deliverable.populate("uploadedBy", "name role avatar");
  const recipient =
    project.client.toString() === req.user._id.toString() ? project.freelancer : project.client;
  if (recipient) {
    await createNotification({
      user: recipient,
      type: "project",
      title: "New Deliverable Uploaded",
      message: `${req.user.name} uploaded '${deliverable.title}' on '${project.title}'.`,
      link: `/projects/${project._id}`,
    });
  }

  emitToProject(project._id, "workspace:deliverableAdded", populated);
  res.status(201).json({ deliverable: populated });
});

export const updateDeliverableStatus = asyncHandler(async (req, res) => {
  const { error, project } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  const deliverable = await Deliverable.findOne({
    _id: req.params.deliverableId,
    project: project._id,
  });
  if (!deliverable) return res.status(404).json({ message: "Deliverable not found" });

  deliverable.status = req.body.status;
  await deliverable.save();
  res.json({ deliverable });
});

export const getProjectMessages = asyncHandler(async (req, res) => {
  const { error } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  const messages = await Message.find({
    messageType: "project",
    project: req.params.projectId,
  })
    .populate("sender", "name role avatar")
    .sort({ createdAt: 1 });

  res.json({ messages });
});

export const postProjectMessage = asyncHandler(async (req, res) => {
  const { error, project } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  const content = (req.body.content || "").trim();
  if (!content) return res.status(400).json({ message: "Message cannot be empty" });

  const msg = await Message.create({
    messageType: "project",
    project: project._id,
    sender: req.user._id,
    content,
    readBy: [req.user._id],
  });
  const populated = await msg.populate("sender", "name role avatar");
  emitToProject(project._id, "project:message", populated);
  res.status(201).json({ message: populated });
});

export const submitReview = asyncHandler(async (req, res) => {
  const { error, project } = await ensureProjectAccess(req.params.projectId, req.user);
  if (error) return res.status(error.status).json({ message: error.message });

  if (project.status !== "completed") {
    return res.status(400).json({ message: "Reviews can only be submitted after project completion" });
  }

  const uid = req.user._id.toString();
  const revieweeId = project.client.toString() === uid ? project.freelancer : project.client;
  if (!revieweeId) {
    return res.status(400).json({ message: "No counterparty found to review" });
  }

  const existing = await Review.findOne({ project: project._id, reviewer: req.user._id });
  if (existing) {
    return res.status(409).json({ message: "You have already reviewed this project" });
  }

  const review = await Review.create({
    project: project._id,
    reviewer: req.user._id,
    reviewee: revieweeId,
    rating: Number(req.body.rating),
    comment: req.body.comment || "",
  });

  const stats = await Review.aggregate([
    { $match: { reviewee: revieweeId } },
    { $group: { _id: "$reviewee", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  if (stats[0]) {
    await User.findByIdAndUpdate(revieweeId, {
      ratingAverage: Number(stats[0].avg.toFixed(2)),
      ratingCount: stats[0].count,
    });
  }

  await logAuditEvent({
    actor: req.user,
    action: "REVIEW_SUBMITTED",
    targetType: "Review",
    targetId: review._id,
    summary: `${req.user.name} left a ${review.rating}-star review on '${project.title}'`,
  });

  const populated = await review.populate("reviewer", "name role avatar");
  res.status(201).json({ review: populated });
});

export const getProjectReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ project: req.params.projectId })
    .populate("reviewer", "name role avatar")
    .sort({ createdAt: -1 });
  res.json({ reviews });
});
