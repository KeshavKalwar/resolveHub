import express from "express"
import mongoose from "mongoose"
import dotenv from "dotenv"
import cors from "cors"
import http from "http" // 1. Import HTTP
import { initSocket } from "./config/socket.js" // 2. Import Socket config

import connectDB from "./config/db.js"
import passport from "./config/passport.js"
import { loadModel } from "./services/aiClassifier.js"

import authRoutes from "./routes/authRoutes.js"
import complaintRoutes from "./routes/complaintRoutes.js"
import analyticsRoutes from "./routes/analyticsRoutes.js"
import leaderboardRoutes from "./routes/leaderboardRoutes.js"
import mapRoutes from "./routes/mapRoutes.js"

import fs from "fs"
import path from "path"

if (fs.existsSync(".env")) {
  dotenv.config({ path: ".env" })
} else if (fs.existsSync("../.env")) {
  dotenv.config({ path: "../.env" })
} else {
  dotenv.config()
}

// Connect to Database
connectDB()
loadModel()

const app = express()

// Middleware
app.use(cors())
app.use(express.json())
app.use(passport.initialize())

// Create the HTTP Server
// We pass the Express 'app' to the HTTP server so it can still handle routes
const server = http.createServer(app)

// Initialize Socket.io
// This attaches WebSockets to the server we just created
initSocket(server)

// Serve Static Uploads
app.use("/public", express.static("public"))

// Routes
app.use("/api/auth", authRoutes)
app.use("/api/complaints", complaintRoutes)
app.use("/api/analytics", analyticsRoutes)
app.use("/api/leaderboard", leaderboardRoutes)
app.use("/api/maps", mapRoutes)

const PORT = process.env.PORT || 5000

// IMPORTANT: Listen using 'server', not 'app'
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})