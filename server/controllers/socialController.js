import User from "../models/User.js";
import Post from "../models/Post.js";
import Review from "../models/Review.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import Project from "../models/Project.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { persistUploadedFile } from "../config/storage.js";
import { emitToUser } from "../socket.js";
import { createNotification } from "../utils/notify.js";

// --- Profiles & Network ---
export const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select("-password").populate("connections", "name headline avatar role");
  if (!user) return res.status(404).json({ message: "User not found" });

  const reviews = await Review.find({ reviewee: user._id })
    .populate("reviewer", "name headline avatar role")
    .populate("project", "title")
    .sort({ createdAt: -1 });

  res.json({ user, reviews });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const allowed = ["name", "headline", "bio", "skills", "hourlyRate", "location"];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  if (req.file) {
    const stored = await persistUploadedFile(req.file, "talentbridge-avatars");
    updates.avatar = stored.url;
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select("-password");
  res.json({ user });
});

export const addExperience = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.experiences.unshift(req.body);
  await user.save();
  res.status(201).json({ user: user.toSafeObject() });
});

export const addEducation = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.education.unshift(req.body);
  await user.save();
  res.status(201).json({ user: user.toSafeObject() });
});

export const toggleConnection = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (targetId === req.user._id.toString()) {
    return res.status(400).json({ message: "Cannot connect with yourself" });
  }
  const [me, target] = await Promise.all([
    User.findById(req.user._id),
    User.findById(targetId),
  ]);
  if (!target) return res.status(404).json({ message: "User not found" });

  const alreadyConnected = me.connections.some((id) => id.toString() === targetId);
  if (alreadyConnected) {
    me.connections = me.connections.filter((id) => id.toString() !== targetId);
    target.connections = target.connections.filter((id) => id.toString() !== me._id.toString());
  } else {
    me.connections.push(target._id);
    target.connections.push(me._id);
    await createNotification({
      user: target._id,
      type: "connection",
      title: "New Network Connection",
      message: `${me.name} connected with you on TalentBridge.`,
      link: `/profile/${me._id}`,
    });
  }
  await Promise.all([me.save(), target.save()]);
  res.json({ connected: !alreadyConnected, connectionsCount: me.connections.length });
});

export const globalSearch = asyncHandler(async (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) return res.json({ users: [], projects: [], posts: [] });

  const regex = { $regex: q, $options: "i" };
  const [users, projects, posts] = await Promise.all([
    User.find({ status: "active", $or: [{ name: regex }, { headline: regex }, { skills: regex }] })
      .select("name headline role skills avatar ratingAverage isVerified")
      .limit(10),
    Project.find({ moderationStatus: { $ne: "removed" }, $or: [{ title: regex }, { description: regex }, { skillsRequired: regex }] })
      .populate("client", "name avatar")
      .limit(10),
    Post.find({ $or: [{ content: regex }, { tags: regex }] })
      .populate("author", "name headline role avatar")
      .limit(10),
  ]);

  res.json({ users, projects, posts });
});

// --- Social Feed ---
export const getFeedPosts = asyncHandler(async (req, res) => {
  const { tag } = req.query;
  const filter = tag ? { tags: { $regex: `^${tag}$`, $options: "i" } } : {};
  const posts = await Post.find(filter)
    .populate("author", "name headline role avatar isVerified")
    .populate("comments.author", "name avatar role")
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({ posts });
});

export const createPost = asyncHandler(async (req, res) => {
  const { content, postType = "update", tags = [] } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ message: "Post content is required" });
  }
  const cleanTags = Array.isArray(tags)
    ? tags.map((t) => t.replace(/^#/, "").trim()).filter(Boolean)
    : [];

  const post = await Post.create({
    author: req.user._id,
    content: content.trim(),
    postType,
    tags: cleanTags,
  });

  const populated = await post.populate("author", "name headline role avatar isVerified");
  res.status(201).json({ post: populated });
});

export const togglePostLike = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });

  const uid = req.user._id.toString();
  const idx = post.likes.findIndex((id) => id.toString() === uid);
  if (idx >= 0) post.likes.splice(idx, 1);
  else post.likes.push(req.user._id);

  await post.save();
  res.json({ likes: post.likes });
});

export const addPostComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });

  const text = (req.body.text || "").trim();
  if (!text) return res.status(400).json({ message: "Comment cannot be empty" });

  post.comments.push({ author: req.user._id, text });
  await post.save();
  const populated = await post.populate("comments.author", "name avatar role");
  res.status(201).json({ comments: populated.comments });
});

// --- Direct Messaging ---
export const getMyConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate("participants", "name headline role avatar")
    .sort({ lastMessageAt: -1 });
  res.json({ conversations });
});

export const startOrGetConversation = asyncHandler(async (req, res) => {
  const { recipientId } = req.body;
  if (!recipientId || recipientId === req.user._id.toString()) {
    return res.status(400).json({ message: "Valid recipientId required" });
  }

  let convo = await Conversation.findOne({
    participants: { $all: [req.user._id, recipientId], $size: 2 },
  }).populate("participants", "name headline role avatar");

  if (!convo) {
    convo = await Conversation.create({ participants: [req.user._id, recipientId] });
    convo = await convo.populate("participants", "name headline role avatar");
  }
  res.json({ conversation: convo });
});

export const getConversationMessages = asyncHandler(async (req, res) => {
  const convo = await Conversation.findById(req.params.id);
  if (!convo || !convo.participants.some((p) => p.toString() === req.user._id.toString())) {
    return res.status(403).json({ message: "Conversation access denied" });
  }

  const messages = await Message.find({
    messageType: "direct",
    conversation: convo._id,
  })
    .populate("sender", "name role avatar")
    .sort({ createdAt: 1 });

  res.json({ messages });
});

export const sendDirectMessage = asyncHandler(async (req, res) => {
  const convo = await Conversation.findById(req.params.id);
  if (!convo || !convo.participants.some((p) => p.toString() === req.user._id.toString())) {
    return res.status(403).json({ message: "Conversation access denied" });
  }

  const content = (req.body.content || "").trim();
  if (!content) return res.status(400).json({ message: "Message cannot be empty" });

  const msg = await Message.create({
    messageType: "direct",
    conversation: convo._id,
    sender: req.user._id,
    content,
    readBy: [req.user._id],
  });

  convo.lastMessage = content;
  convo.lastMessageAt = new Date();
  await convo.save();

  const populated = await msg.populate("sender", "name role avatar");
  for (const participantId of convo.participants) {
    emitToUser(participantId, "direct:message", {
      conversationId: convo._id,
      message: populated,
    });
    if (participantId.toString() !== req.user._id.toString()) {
      await createNotification({
        user: participantId,
        type: "message",
        title: `Message from ${req.user.name}`,
        message: content.slice(0, 90),
        link: "/messages",
      });
    }
  }

  res.status(201).json({ message: populated });
});

// --- Notifications ---
export const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(40);
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  res.json({ notifications, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true }
  );
  res.json({ success: true });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true });
});
