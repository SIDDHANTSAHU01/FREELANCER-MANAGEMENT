import express from "express";
import { getMyProposals, acceptProposal } from "../controllers/proposalController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/mine", protect, authorizeRoles("freelancer"), getMyProposals);
router.patch("/:proposalId/accept", protect, authorizeRoles("client", "admin"), acceptProposal);

export default router;
