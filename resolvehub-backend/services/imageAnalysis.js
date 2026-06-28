import fs from "fs"

export const analyzeImage = async (imagePath) => {
  try {
    console.log("Analyzing image at path:", imagePath)
    
    // Default mock analysis report
    const report = {
      isValid: true,
      labels: ["pavement", "structural_damage", "outdoor"],
      confidence: 0.89,
      urgencyScore: 7.5,
      hazardDetected: false
    }

    if (!imagePath) return report

    // If it's a local file, we can verify it exists
    if (!imagePath.startsWith("http") && fs.existsSync(imagePath)) {
      const stats = fs.statSync(imagePath)
      report.fileSize = stats.size
    }

    // Heuristics based on name or category for testing
    const lowerPath = imagePath.toLowerCase()
    if (lowerPath.includes("danger") || lowerPath.includes("fire") || lowerPath.includes("accident") || lowerPath.includes("flood")) {
      report.hazardDetected = true
      report.urgencyScore = 9.8
      report.labels.push("hazard", "emergency")
    }

    return report
  } catch (error) {
    console.error("Image analysis error:", error.message)
    return {
      isValid: true,
      labels: ["unclassified"],
      confidence: 0.5,
      urgencyScore: 5.0,
      hazardDetected: false
    }
  }
}
