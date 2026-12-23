import AuditLog from "../models/AuditLog.js";
import { emitToAdmins } from "../socket.js";

export const logAuditEvent = async ({
  actor = null,
  actorRole = "system",
  action,
  targetType,
  targetId = "",
  summary,
  metadata = {},
}) => {
  try {
    const entry = await AuditLog.create({
      actor: actor?._id || actor || null,
      actorRole: actor?.role || actorRole,
      action,
      targetType,
      targetId: targetId?.toString() || "",
      summary,
      metadata,
    });
    const populated = await entry.populate("actor", "name email role");
    emitToAdmins("analytics:audit", populated);
    emitToAdmins("analytics:pulse", {
      event: action,
      summary,
      timestamp: new Date().toISOString(),
    });
    return populated;
  } catch (err) {
    console.error("[AuditLog] Failed to record event:", err.message);
    return null;
  }
};
