import express from "express";
import {
  getUserProfile,
  updateMyProfile,
  addExperience,
  addEducation,
  toggleConnection,
  globalSearch,
  getFeedPosts,
  createPost,
  togglePostLike,
  addPostComment,
  getMyConversations,
  startOrGetConversation,
  getConversationMessages,
  sendDirectMessage,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/socialController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../config/storage.js";

const router = express.Router();

// Profiles & Connections
router.get("/users/:id", getUserProfile);
router.patch("/users/me", protect, upload.single("avatar"), updateMyProfile);
router.post("/users/me/experience", protect, addExperience);
router.post("/users/me/education", protect, addEducation);
router.post("/users/:id/connect", protect, toggleConnection);

// Global Search
router.get("/search", globalSearch);

// Feed
router.get("/posts", getFeedPosts);
router.post("/posts", protect, createPost);
router.post("/posts/:id/like", protect, togglePostLike);
router.post("/posts/:id/comments", protect, addPostComment);

// Direct Conversations
router.get("/conversations", protect, getMyConversations);
router.post("/conversations", protect, startOrGetConversation);
router.get("/conversations/:id/messages", protect, getConversationMessages);
router.post("/conversations/:id/messages", protect, sendDirectMessage);

// Notifications
router.get("/notifications", protect, getNotifications);
router.patch("/notifications/read-all", protect, markAllNotificationsRead);
router.patch("/notifications/:id/read", protect, markNotificationRead);

export default router;
