import Complaint from "../models/Complaint.model.js"
import { clusterComplaints } from "../utils/geoCluster.js"

export const getHeatmapData = async (req, res) => {
  try {
    const query = {
      "location.lat": { $exists: true, $ne: null },
      "location.lng": { $exists: true, $ne: null }
    }
    if (req.user.role === "staff") {
      query.$or = [
        { assignedTo: req.user._id }
      ]
      if (req.user.department) {
        query.$or.push({ category: req.user.department })
      }
    }
    const complaints = await Complaint.find(query)

    const heatmap = complaints.map(c => ({
      _id: c._id,
      title: c.title,
      category: c.category,
      status: c.status,
      lat: c.location.lat,
      lng: c.location.lng,
      address: c.location.address,
      weight: c.status === "pending" ? 1.5 : 1
    }))

    res.json(heatmap)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getClusters = async (req, res) => {
  try {
    const query = {
      "location.lat": { $exists: true, $ne: null },
      "location.lng": { $exists: true, $ne: null }
    }
    if (req.user.role === "staff") {
      query.$or = [
        { assignedTo: req.user._id }
      ]
      if (req.user.department) {
        query.$or.push({ category: req.user.department })
      }
    }
    const complaints = await Complaint.find(query)

    const clusters = clusterComplaints(complaints)
    res.json(clusters)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
