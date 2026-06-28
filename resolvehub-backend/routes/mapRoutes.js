import express from "express"
import { getHeatmapData, getClusters } from "../controllers/mapController.js"
import protect from "../middlewares/authMiddleware.js"

const router = express.Router()

router.get("/heatmap", protect, getHeatmapData)
router.get("/clusters", protect, getClusters)

export default router
