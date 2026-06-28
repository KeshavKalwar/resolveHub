import cosineSimilarity from "cosine-similarity"
import Complaint from "../models/Complaint.model.js"

const KEYWORDS = ["pothole", "sewage", "leak", "power", "crime", "road", "garbage", "trash", "water", "light"]

// Converts text into a 10-dimensional word-count vector
export const getVector = (text = "") => {
  const clean = text.toLowerCase()
  const vector = KEYWORDS.map(kw => {
    const regex = new RegExp(kw, "g")
    const matches = clean.match(regex)
    return matches ? matches.length : 0
  })
  return vector
}

export const checkDuplicate = async (textVector) => {
  try {
    // If the vector is all zeros, similarity cannot be calculated properly, so return no duplicate
    if (textVector.every(v => v === 0)) {
      return null
    }

    // Retrieve recent complaints that have a valid vectorEmbedding
    const complaints = await Complaint.find({
      vectorEmbedding: { $exists: true, $not: { $size: 0 } }
    }).limit(50)

    for (const c of complaints) {
      if (!c.vectorEmbedding || c.vectorEmbedding.length !== textVector.length) {
        continue
      }
      
      const similarity = cosineSimilarity(textVector, c.vectorEmbedding)
      
      if (similarity > 0.85) { // 85% similarity threshold
        return c._id
      }
    }
  } catch (error) {
    console.error("Duplicate detection error:", error.message)
  }

  return null
}
