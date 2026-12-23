import Notification from "../models/Notification.js";
import { emitToUser } from "../socket.js";

export const createNotification = async ({
  user,
  type = "system",
  title,
  message,
  link = "/dashboard",
}) => {
  try {
    const notification = await Notification.create({
      user,
      type,
      title,
      message,
      link,
    });
    emitToUser(user, "notification:new", notification);
    return notification;
  } catch (err) {
    console.error("[Notify] Failed to create notification:", err.message);
    return null;
  }
};
