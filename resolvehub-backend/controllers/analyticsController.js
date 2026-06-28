import Complaint from "../models/Complaint.model.js"

export const getAnalytics = async (req, res) => {
  try {
    const filter = {}
    if (req.user.role === "staff") {
      filter.$or = [
        { assignedTo: req.user._id }
      ]
      if (req.user.department) {
        filter.$or.push({ category: req.user.department })
      }
    }

    //comment-test 
    
    const total = await Complaint.countDocuments(filter)
    const resolved = await Complaint.countDocuments({ ...filter, status: "resolved" })
    const pending = await Complaint.countDocuments({ ...filter, status: "pending" })
    const inProgress = await Complaint.countDocuments({ ...filter, status: "in_progress" })
    const assigned = await Complaint.countDocuments({ ...filter, status: "assigned" })

    // SLA breakdown
    const now = new Date()
    const overdue = await Complaint.countDocuments({
      ...filter,
      status: { $ne: "resolved" },
      slaDeadline: { $lt: now }
    })

    const categories = await Complaint.aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 }
        }
      }
    ])

    // Monthly trends (grouped by month of creation)
    const trends = await Complaint.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { $month: "$createdAt" },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ])

    res.json({
      total,
      resolved,
      pending,
      inProgress,
      assigned,
      overdue,
      categories: categories.map(cat => ({
        name: cat._id || "unassigned",
        count: cat.count
      })),
      trends: trends.map(t => ({
        month: t._id,
        count: t.count
      }))
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
