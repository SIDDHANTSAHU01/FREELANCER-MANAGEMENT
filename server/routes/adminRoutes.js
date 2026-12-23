import express from "express";
import {
  listAdminUsers,
  updateAdminUser,
  listAdminProjects,
  moderateAdminProject,
  getAuditLogs,
} from "../controllers/adminController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("admin"));

router.get("/users", listAdminUsers);
router.patch("/users/:id", updateAdminUser);
router.get("/projects", listAdminProjects);
router.patch("/projects/:id", moderateAdminProject);
router.get("/audit-logs", getAuditLogs);

export default router;
