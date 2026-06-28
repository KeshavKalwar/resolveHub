import cloudinary from "cloudinary"
import { CloudinaryStorage } from "multer-storage-cloudinary"
import multer from "multer"
import fs from "fs"
import path from "path"

let storage

const isCloudinaryConfigured = 
  process.env.CLOUDINARY_NAME && 
  process.env.CLOUDINARY_NAME !== "xxxx" &&
  process.env.CLOUDINARY_KEY && 
  process.env.CLOUDINARY_KEY !== "xxxx" &&
  process.env.CLOUDINARY_SECRET && 
  process.env.CLOUDINARY_SECRET !== "xxxx" &&
  process.env.CLOUDINARY_SECRET !== "YOUR_FULL_API_SECRET_HERE"

if (isCloudinaryConfigured) {
  try {
    cloudinary.v2.config({
      cloud_name: process.env.CLOUDINARY_NAME,
      api_key: process.env.CLOUDINARY_KEY,
      api_secret: process.env.CLOUDINARY_SECRET
    })

    storage = new CloudinaryStorage({
      cloudinary: cloudinary.v2,
      params: {
        folder: "resolvehub",
        allowed_formats: ["jpg", "jpeg", "png", "webp"]
      }
    })
    console.log("☁️ Cloudinary Storage Configured successfully")
  } catch (err) {
    console.error("❌ Failed to configure Cloudinary, falling back to disk storage:", err.message)
    storage = null
  }
}

if (!storage) {
  // Ensure local uploads directory exists
  const uploadDir = path.resolve("public/uploads")
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true })
  }

  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadDir)
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9)
      cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname))
    }
  })
  console.log("💾 Local Disk Storage configured (fallback) at public/uploads")
}

export default storage
export { isCloudinaryConfigured }
