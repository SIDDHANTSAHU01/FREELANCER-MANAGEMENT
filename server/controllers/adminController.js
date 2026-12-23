import User from "../models/User.js";
import Project from "../models/Project.js";
import AuditLog from "../models/AuditLog.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { logAuditEvent } from "../utils/auditLogger.js";
import { createNotification } from "../utils/notify.js";

export const listAdminUsers = asyncHandler(async (req, res) => {
  const { role, status, search } = req.query;
  const filter = {};
  if (role && role !== "all") filter.role = role;
  if (status && status !== "all") filter.status = status;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  const users = await User.find(filter).select("-password").sort({ createdAt: -1 });
  res.json({ users });
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  const { status, isVerified, role, suspensionReason } = req.body;
  const user = await User.findById(req.params.id).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });

  if (user._id.toString() === req.user._id.toString() && status === "suspended") {
    return res.status(400).json({ message: "Admins cannot suspend their own account" });
  }

  if (status && ["active", "suspended"].includes(status)) {
    user.status = status;
    user.suspensionReason = status === "suspended" ? suspensionReason || "Suspended by admin" : "";
  }
  if (typeof isVerified === "boolean") user.isVerified = isVerified;
  if (role && ["client", "freelancer", "admin"].includes(role)) user.role = role;

  await user.save();

  await createNotification({
    user: user._id,
    type: "system",
    title: "Account Updated by Admin",
    message: `Your account status is ${user.status}${user.isVerified ? " (Verified)" : ""}.`,
    link: "/dashboard",
  });

  await logAuditEvent({
    actor: req.user,
    action: "ADMIN_USER_UPDATED",
    targetType: "User",
    targetId: user._id,
    summary: `Admin ${req.user.name} updated ${user.name} (role=${user.role}, status=${user.status}, verified=${user.isVerified})`,
  });

  res.json({ user });
});

export const listAdminProjects = asyncHandler(async (req, res) => {
  const { status, moderationStatus } = req.query;
  const filter = {};
  if (status && status !== "all") filter.status = status;
  if (moderationStatus && moderationStatus !== "all") filter.moderationStatus = moderationStatus;

  const projects = await Project.find(filter)
    .populate("client", "name email")
    .populate("freelancer", "name email")
    .sort({ updatedAt: -1 });

  res.json({ projects });
});

export const moderateAdminProject = asyncHandler(async (req, res) => {
  const { moderationStatus, status, resolutionNote } = req.body;
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });

  if (moderationStatus && ["approved", "flagged", "removed"].includes(moderationStatus)) {
    project.moderationStatus = moderationStatus;
  }
  if (status && ["open", "in_progress", "in_review", "completed", "disputed", "cancelled"].includes(status)) {
    project.status = status;
    if (status === "completed") project.completedAt = new Date();
  }
  if (resolutionNote !== undefined) project.disputeReason = resolutionNote;

  await project.save();

  for (const memberId of [project.client, project.freelancer].filter(Boolean)) {
    await createNotification({
      user: memberId,
      type: "system",
      title: "Admin Moderation Update",
      message: `Project '${project.title}' updated: status=${project.status}, moderation=${project.moderationStatus}.`,
      link: `/projects/${project._id}`,
    });
  }

  await logAuditEvent({
    actor: req.user,
    action: "ADMIN_PROJECT_MODERATED",
    targetType: "Project",
    targetId: project._id,
    summary: `Admin ${req.user.name} moderated '${project.title}' (${project.moderationStatus} / ${project.status})`,
  });

  res.json({ project });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 150);
  const logs = await AuditLog.find()
    .populate("actor", "name email role")
    .sort({ createdAt: -1 })
    .limit(limit);
  res.json({ logs });
});
