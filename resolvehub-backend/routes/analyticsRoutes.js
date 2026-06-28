import express from "express"
import { getAnalytics } from "../controllers/analyticsController.js"
import protect from "../middlewares/authMiddleware.js"
import roleCheck from "../middlewares/roleMiddleware.js"

const router = express.Router()

// Allow staff and admins to view detailed dashboard analytics
router.get("/", protect, roleCheck("staff", "admin"), getAnalytics)

export default router
