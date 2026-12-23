import { z } from "zod";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { signToken } from "../middleware/authMiddleware.js";
import { logAuditEvent } from "../utils/auditLogger.js";

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  role: z.enum(["client", "freelancer"]).default("freelancer"),
  headline: z.string().max(120).optional(),
  skills: z.array(z.string()).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, headline, skills } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: "An account with this email already exists" });
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    headline: headline || (role === "client" ? "Hiring Manager" : "Independent Specialist"),
    skills: skills || [],
  });

  await logAuditEvent({
    actor: user,
    action: "USER_REGISTERED",
    targetType: "User",
    targetId: user._id,
    summary: `${user.name} registered as ${user.role}`,
  });

  const token = signToken(user);
  res.status(201).json({ token, user: user.toSafeObject() });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  if (user.status === "suspended") {
    return res.status(403).json({
      message: "Account is suspended",
      reason: user.suspensionReason || "Contact platform support",
    });
  }

  user.lastActiveAt = new Date();
  await user.save();

  const token = signToken(user);
  res.json({ token, user: user.toSafeObject() });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});
