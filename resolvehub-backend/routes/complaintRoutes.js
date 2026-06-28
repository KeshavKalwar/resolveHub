import express from "express"
import protect from "../middlewares/authMiddleware.js"
import upload from "../middlewares/uploadMiddleware.js"
import {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
  assignComplaintManual,
  triggerManualEscalationCheck
} from "../controllers/complaintController.js"

const router = express.Router()

router.post("/create", protect, upload.single("image"), createComplaint)
router.get("/", protect, getComplaints)
router.get("/:id", protect, getComplaintById)
router.put("/:id/status", protect, updateComplaintStatus)
router.put("/:id/assign", protect, assignComplaintManual)
router.post("/escalate-check", protect, triggerManualEscalationCheck)

export default router
