import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const signToken = (user) => {
  const secret = process.env.JWT_SECRET || "dev-fallback-secret-change-me";
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

export const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET || "dev-fallback-secret-change-me";
  return jwt.verify(token, secret);
};

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "User account no longer exists" });
    }
    if (user.status === "suspended") {
      return res.status(403).json({
        message: "Account suspended by administrator",
        reason: user.suspensionReason || "Policy violation",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Access denied. Required role: ${allowedRoles.join(" or ")}`,
    });
  }
  next();
};
