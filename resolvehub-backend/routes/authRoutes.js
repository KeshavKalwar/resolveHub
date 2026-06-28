import express from "express"
import { registerUser, loginUser, getProfile, mockSocialLogin, getStaffList, updateProfile } from "../controllers/authController.js"
import protect from "../middlewares/authMiddleware.js"
import upload from "../middlewares/uploadMiddleware.js"
import passport from "passport"
import generateToken from "../utils/generateToken.js"

const router = express.Router()

router.post("/register", registerUser)
router.post("/login", loginUser)
router.get("/profile", protect, getProfile)
router.put("/profile/update", protect, upload.single("avatar"), updateProfile)
router.get("/staff", protect, getStaffList)
router.post("/mock-social", mockSocialLogin)

// Google OAuth
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }))
router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/login", session: false }),
  (req, res) => {
    // Generate token and redirect back to frontend
    const token = generateToken(req.user._id)
    res.redirect(`${process.env.FRONTEND_URL || "http://localhost:5173"}/oauth-success?token=${token}`)
  }
)

// GitHub OAuth
router.get("/github", passport.authenticate("github", { scope: ["user:email"] }))
router.get(
  "/github/callback",
  passport.authenticate("github", { failureRedirect: "/login", session: false }),
  (req, res) => {
    const token = generateToken(req.user._id)
    res.redirect(`${process.env.FRONTEND_URL || "http://localhost:5173"}/oauth-success?token=${token}`)
  }
)

export default router
