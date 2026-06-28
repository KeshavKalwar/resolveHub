import express from "express"
import { getLeaderboard } from "../controllers/leaderboardController.js"
import protect from "../middlewares/authMiddleware.js"

const router = express.Router()

// Allow all logged in users (citizens, staff, admins) to view the leaderboard gamification stats
router.get("/", protect, getLeaderboard)

export default router
