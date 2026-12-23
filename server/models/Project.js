import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: [
        "Full-Stack Web",
        "AI & Data",
        "Mobile Apps",
        "UI/UX Design",
        "Cloud & DevOps",
        "API & Backend",
      ],
      default: "Full-Stack Web",
    },
    skillsRequired: [{ type: String, trim: true }],
    budget: { type: Number, required: true, min: 10 },
    timelineDays: { type: Number, default: 14, min: 1 },
    status: {
      type: String,
      enum: ["open", "in_progress", "in_review", "completed", "disputed", "cancelled"],
      default: "open",
    },
    moderationStatus: {
      type: String,
      enum: ["approved", "flagged", "removed"],
      default: "approved",
    },
    disputeReason: { type: String, default: "" },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    freelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    acceptedProposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Proposal",
      default: null,
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

projectSchema.index({ status: 1, category: 1, createdAt: -1 });
projectSchema.index({ title: "text", description: "text", skillsRequired: "text" });

export default mongoose.model("Project", projectSchema);
