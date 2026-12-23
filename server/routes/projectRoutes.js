import express from "express";
import {
  listProjects,
  getMyProjects,
  getProjectById,
  createProject,
  updateProjectStatus,
  createProjectSchema,
} from "../controllers/projectController.js";
import {
  submitProposal,
  getProjectProposals,
  proposalSchema,
} from "../controllers/proposalController.js";
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  taskSchema,
  getDeliverables,
  uploadDeliverable,
  updateDeliverableStatus,
  getProjectMessages,
  postProjectMessage,
  submitReview,
  getProjectReviews,
} from "../controllers/workspaceController.js";
import {
  getProjectInvoices,
  createInvoice,
  createInvoiceSchema,
} from "../controllers/billingController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { upload } from "../config/storage.js";

const router = express.Router();

router.get("/", listProjects);
router.get("/mine", protect, getMyProjects);
router.post("/", protect, authorizeRoles("client", "admin"), validate(createProjectSchema), createProject);
router.get("/:id", getProjectById);
router.patch("/:id/status", protect, updateProjectStatus);

// Proposals nested under project
router.get("/:projectId/proposals", protect, getProjectProposals);
router.post(
  "/:projectId/proposals",
  protect,
  authorizeRoles("freelancer"),
  validate(proposalSchema),
  submitProposal
);

// Workspace: Kanban tasks
router.get("/:projectId/tasks", protect, getTasks);
router.post("/:projectId/tasks", protect, validate(taskSchema), createTask);
router.patch("/:projectId/tasks/:taskId", protect, updateTask);
router.delete("/:projectId/tasks/:taskId", protect, deleteTask);

// Workspace: Deliverables
router.get("/:projectId/deliverables", protect, getDeliverables);
router.post("/:projectId/deliverables", protect, upload.single("file"), uploadDeliverable);
router.patch("/:projectId/deliverables/:deliverableId", protect, updateDeliverableStatus);

// Workspace: Project Chat
router.get("/:projectId/messages", protect, getProjectMessages);
router.post("/:projectId/messages", protect, postProjectMessage);

// Workspace: Invoices & Reviews
router.get("/:projectId/invoices", protect, getProjectInvoices);
router.post(
  "/:projectId/invoices",
  protect,
  authorizeRoles("freelancer"),
  validate(createInvoiceSchema),
  createInvoice
);
router.get("/:projectId/reviews", getProjectReviews);
router.post("/:projectId/reviews", protect, submitReview);

export default router;
