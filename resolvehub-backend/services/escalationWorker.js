import cron from "node-cron"
import Complaint from "../models/Complaint.model.js"
import User from "../models/user.model.js"

export const checkAndEscalate = async () => {
  try {
    const now = new Date()
    
    // Find all complaints not resolved and past SLA deadline
    const overdue = await Complaint.find({
      status: { $ne: "resolved" },
      slaDeadline: { $lt: now },
      // Avoid re-escalating if already logged
      "logs.action": { $ne: "escalated" }
    })

    if (overdue.length === 0) {
      return { status: "success", count: 0 }
    }

    // Find an Admin user to assign escalated complaints to
    const adminUser = await User.findOne({ role: "admin" })

    for (const complaint of overdue) {
      console.log(`[ESCALATION] Complaint ${complaint._id} is past SLA. Escalating...`)
      
      const escalationLog = {
        action: "escalated",
        notes: "Automated escalation: Complaint has exceeded SLA deadline.",
        timestamp: new Date()
      }

      complaint.logs.push(escalationLog)
      
      // If we have an admin, assign to them
      if (adminUser) {
        complaint.assignedTo = adminUser._id
        complaint.status = "assigned"
      }
      
      await complaint.save()
    }
    
    return { status: "success", count: overdue.length }
  } catch (error) {
    console.error("❌ Escalation worker failed:", error.message)
    return { status: "error", message: error.message }
  }
}

// Schedule the cron job to run every hour
cron.schedule("0 * * * *", async () => {
  console.log("[CRON] Running hourly SLA escalation check...")
  await checkAndEscalate()
})
