import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    messageType: {
      type: String,
      enum: ["project", "direct"],
      required: true,
    },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", default: null },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

export default mongoose.model("Message", messageSchema);
