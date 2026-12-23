import mongoose from "mongoose";

const deliverableSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    notes: { type: String, default: "" },
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    storage: { type: String, enum: ["local", "cloudinary"], default: "local" },
    status: {
      type: String,
      enum: ["submitted", "approved", "revision_requested"],
      default: "submitted",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Deliverable", deliverableSchema);
