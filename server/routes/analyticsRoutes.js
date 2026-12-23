import express from "express";
import { getMyAnalytics, getAdminAnalytics } from "../controllers/analyticsController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/me", protect, getMyAnalytics);
router.get("/admin", protect, authorizeRoles("admin"), getAdminAnalytics);

export default router;
