import express from "express";
import { getMyInvoices, payInvoice } from "../controllers/billingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/invoices/mine", protect, getMyInvoices);
router.post("/invoices/:invoiceId/pay", protect, payInvoice);

export default router;
