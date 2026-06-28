import Complaint from "../models/Complaint.model.js"

export const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Complaint.aggregate([
      {
        $match: {
          status: "resolved",
          assignedTo: { $ne: null }
        }
      },
      {
        $group: {
          _id: "$assignedTo",
          resolvedCount: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "userInfo"
        }
      },
      {
        $unwind: "$userInfo"
      },
      {
        $project: {
          _id: 1,
          resolvedCount: 1,
          name: "$userInfo.name",
          department: "$userInfo.department",
          avatar: "$userInfo.avatar",
          role: "$userInfo.role"
        }
      },
      {
        $sort: { resolvedCount: -1 }
      },
      {
        $limit: 10
      }
    ])

    res.json(leaderboard)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
