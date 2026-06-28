import * as tf from "@tensorflow/tfjs"
import fs from "fs"
import path from "path"

let model = null

// Define category list
const categories = [
  "roads",
  "sanitation",
  "water",
  "electricity",
  "safety"
]

export const loadModel = async () => {
  try {
    const modelPath = path.resolve("models/complaint_model/model.json")
    if (fs.existsSync(modelPath)) {
      model = await tf.loadLayersModel(`file://${modelPath}`)
      console.log("✅ Custom TensorFlow AI Model Loaded successfully")
    } else {
      console.log("⚠️ No custom TensorFlow model found at models/complaint_model/model.json. Using keyword-based heuristic classifier.")
    }
  } catch (error) {
    console.error("❌ Failed to load custom TensorFlow model:", error.message)
    console.log("ℹ️ Falling back to keyword-based heuristic classifier.")
  }
}

// Heuristic keyword classifier as a fallback
export const heuristicClassify = (text = "") => {
  const cleanText = text.toLowerCase()

  if (cleanText.includes("pothole") || cleanText.includes("road") || cleanText.includes("street") || cleanText.includes("asphalt") || cleanText.includes("pavement") || cleanText.includes("highway")) {
    return "roads"
  }
  if (cleanText.includes("trash") || cleanText.includes("garbage") || cleanText.includes("waste") || cleanText.includes("sanitation") || cleanText.includes("sewage") || cleanText.includes("litter") || cleanText.includes("dump")) {
    return "sanitation"
  }
  if (cleanText.includes("water") || cleanText.includes("leak") || cleanText.includes("pipe") || cleanText.includes("drain") || cleanText.includes("supply") || cleanText.includes("flooding")) {
    return "water"
  }
  if (cleanText.includes("power") || cleanText.includes("electricity") || cleanText.includes("light") || cleanText.includes("outage") || cleanText.includes("wire") || cleanText.includes("blackout")) {
    return "electricity"
  }
  if (cleanText.includes("safety") || cleanText.includes("security") || cleanText.includes("crime") || cleanText.includes("police") || cleanText.includes("robbery") || cleanText.includes("danger") || cleanText.includes("harass")) {
    return "safety"
  }

  return "roads" // default categorizer routing
}

export const classifyComplaint = async (text) => {
  if (!model) {
    return heuristicClassify(text)
  }

  try {
    // Basic text length feature representation or simple inference
    const tensor = tf.tensor2d([[text ? text.length : 0]])
    const prediction = model.predict(tensor)
    const index = prediction.argMax(1).dataSync()[0]
    return categories[index] || "roads"
  } catch (err) {
    console.error("TensorFlow inference failed, falling back to heuristics:", err.message)
    return heuristicClassify(text)
  }
}
