import { Server } from "socket.io";
import { verifyToken } from "./middleware/authMiddleware.js";
import User from "./models/User.js";
import Project from "./models/Project.js";
import Conversation from "./models/Conversation.js";
import Message from "./models/Message.js";

let io = null;
const onlineUsers = new Map(); // userId -> Set<socketId>

export const getOnlineUserCount = () => onlineUsers.size;
export const getOnlineUserIds = () => Array.from(onlineUsers.keys());

export const emitToUser = (userId, event, payload) => {
  if (!io || !userId) return;
  io.to(`user:${userId.toString()}`).emit(event, payload);
};

export const emitToProject = (projectId, event, payload) => {
  if (!io || !projectId) return;
  io.to(`project:${projectId.toString()}`).emit(event, payload);
};

export const emitToAdmins = (event, payload) => {
  if (!io) return;
  io.to("admin:analytics").emit(event, payload);
};

export const initSocket = (httpServer, allowedOrigins = []) => {
  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers.authorization || "").replace("Bearer ", "");
      if (!token) {
        return next(new Error("Authentication token required"));
      }
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select("_id name role status avatar");
      if (!user || user.status === "suspended") {
        return next(new Error("Unauthorized or suspended account"));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error("Invalid socket authentication token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    socket.join(`user:${userId}`);
    if (socket.user.role === "admin") {
      socket.join("admin:analytics");
    }

    emitToAdmins("analytics:presence", {
      onlineUsers: getOnlineUserCount(),
      onlineUserIds: getOnlineUserIds(),
      timestamp: new Date().toISOString(),
    });

    socket.on("joinProjectRoom", async (projectId) => {
      try {
        const project = await Project.findById(projectId).select("client freelancer");
        if (!project) return;
        const isMember =
          socket.user.role === "admin" ||
          project.client.toString() === userId ||
          project.freelancer?.toString() === userId;
        if (isMember) {
          socket.join(`project:${projectId}`);
        }
      } catch (err) {
        console.error("[Socket] joinProjectRoom error:", err.message);
      }
    });

    socket.on("leaveProjectRoom", (projectId) => {
      socket.leave(`project:${projectId}`);
    });

    socket.on("project:typing", ({ projectId, isTyping }) => {
      socket.to(`project:${projectId}`).emit("project:typing", {
        userId,
        name: socket.user.name,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on("project:message", async ({ projectId, content }) => {
      try {
        if (!content || !content.trim()) return;
        const project = await Project.findById(projectId).select("client freelancer");
        if (!project) return;
        const isMember =
          socket.user.role === "admin" ||
          project.client.toString() === userId ||
          project.freelancer?.toString() === userId;
        if (!isMember) return;

        const msg = await Message.create({
          messageType: "project",
          project: projectId,
          sender: userId,
          content: content.trim(),
          readBy: [userId],
        });
        const populated = await msg.populate("sender", "name role avatar");
        io.to(`project:${projectId}`).emit("project:message", populated);
      } catch (err) {
        console.error("[Socket] project:message error:", err.message);
      }
    });

    socket.on("joinConversation", async (conversationId) => {
      try {
        const convo = await Conversation.findById(conversationId).select("participants");
        if (!convo) return;
        const isParticipant = convo.participants.some((p) => p.toString() === userId);
        if (isParticipant) {
          socket.join(`conversation:${conversationId}`);
        }
      } catch (err) {
        console.error("[Socket] joinConversation error:", err.message);
      }
    });

    socket.on("disconnect", () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
        }
      }
      emitToAdmins("analytics:presence", {
        onlineUsers: getOnlineUserCount(),
        onlineUserIds: getOnlineUserIds(),
        timestamp: new Date().toISOString(),
      });
    });
  });

  return io;
};
