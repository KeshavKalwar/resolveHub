import Complaint from "../models/Complaint.model.js"
import User from "../models/user.model.js"
import calculateSLA from "../services/slaService.js"
import { getIO } from "../config/socket.js"
import { classifyComplaint } from "../services/aiClassifier.js"
import { getVector, checkDuplicate } from "../services/duplicateDetector.js"
import { assignComplaint } from "../services/assignmentService.js"
import { analyzeImage } from "../services/imageAnalysis.js"
import { checkAndEscalate } from "../services/escalationWorker.js"
import path from "path"

export const createComplaint = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        message: "Please upload an image supporting your complaint." 
      })
    }

    const { title, description, address, lat, lng } = req.body
    let category = req.body.category

    // 1. Auto AI Categorization if not provided
    if (!category || category === "undefined" || category === "") {
      category = await classifyComplaint(description || title)
      console.log(`🤖 AI Auto-categorized grievance to category: "${category}"`)
    }

    // 2. Vectorize text and Check for duplicate complaints
    const textVector = getVector(description + " " + title)
    const duplicateId = await checkDuplicate(textVector)

    // 3. Image analysis
    // Resolve relative path for local disk files or use direct Cloudinary URL
    let imagePath = req.file.path
    if (req.file.destination) {
      // Local file storage fallback
      const filename = req.file.filename
      imagePath = `/public/uploads/${filename}`
    }

    const imgAnalysis = await analyzeImage(req.file.path)

    // 4. Calculate SLA
    const slaDeadline = calculateSLA(category)

    // 5. Smart Assignment (find worker with least load in this category)
    const assignedWorker = await assignComplaint(category)

    const complaintData = {
      title,
      description,
      category,
      image: imagePath,
      citizen: req.user._id,
      location: {
        lat: lat ? parseFloat(lat) : undefined,
        lng: lng ? parseFloat(lng) : undefined,
        address
      },
      slaDeadline,
      vectorEmbedding: textVector,
      imageAnalysis: imgAnalysis,
      status: assignedWorker ? "assigned" : "pending",
      assignedTo: assignedWorker ? assignedWorker._id : undefined,
      logs: [{
        action: "created",
        notes: duplicateId 
          ? `Grievance submitted. Warning: Potential duplicate of complaint ID ${duplicateId} detected.` 
          : "Grievance registered in the system.",
        updatedBy: req.user._id
      }]
    }

    if (assignedWorker) {
      complaintData.logs.push({
        action: "assigned",
        notes: `Automatically assigned to ${assignedWorker.name} (Department: ${category}) based on current workload.`,
        updatedBy: req.user._id
      })
    }

    const complaint = await Complaint.create(complaintData)

    // Fetch details to return complete citizen/assigned worker info
    const populatedComplaint = await Complaint.findById(complaint._id)
      .populate("citizen", "name email avatar")
      .populate("assignedTo", "name email department role avatar")

    // Socket.io real-time emit
    try {
      const ioInstance = getIO()
      if (ioInstance) {
        ioInstance.emit("complaintCreated", populatedComplaint)
        if (assignedWorker) {
          ioInstance.emit("complaintAssigned", {
            complaintId: complaint._id,
            workerId: assignedWorker._id,
            workerName: assignedWorker.name
          })
        }
      }
    } catch (err) {
      console.error("Socket emit failed:", err.message)
    }

    res.status(201).json(populatedComplaint)
  } catch (error) {
    res.status(500).json({ message: "Failed to log complaint", error: error.message })
  }
}

export const getComplaints = async (req, res) => {
  try {
    const { status, category, search } = req.query
    const query = {}

    // Role-based Access Control constraints
    if (req.user.role === "citizen") {
      query.citizen = req.user._id
    } else if (req.user.role === "staff") {
      query.$or = [
        { assignedTo: req.user._id }
      ]
      if (req.user.department) {
        query.$or.push({ category: req.user.department })
      }
    }
    // Admins have no role filtering (can view all)

    // Apply optional query filters
    if (status) {
      query.status = status
    }
    if (category) {
      query.category = category
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } }
      ]
    }

    const complaints = await Complaint.find(query)
      .populate("citizen", "name email avatar")
      .populate("assignedTo", "name email department avatar")
      .sort({ createdAt: -1 })

    res.json(complaints)
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch complaints", error: error.message })
  }
}

export const getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate("citizen", "name email avatar")
      .populate("assignedTo", "name email department role avatar")
      .populate("logs.updatedBy", "name role")

    if (!complaint) {
      return res.status(404).json({ message: "Complaint not found" })
    }

    // Citizen can only access their own complaints
    if (req.user.role === "citizen" && complaint.citizen._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized access to this complaint" })
    }

    res.json(complaint)
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch complaint details", error: error.message })
  }
}

export const updateComplaintStatus = async (req, res) => {
  try {
    const { status, notes } = req.body
    const complaint = await Complaint.findById(req.params.id)

    if (!complaint) {
      return res.status(404).json({ message: "Complaint not found" })
    }

    // Role verification
    if (req.user.role === "citizen") {
      return res.status(403).json({ message: "Citizens cannot modify complaint status" })
    }

    if (status) {
      complaint.status = status
    }

    // Log the change
    complaint.logs.push({
      action: status ? `status_update: ${status}` : "comment",
      notes: notes || `Complaint status updated to: ${status}`,
      updatedBy: req.user._id
    })

    await complaint.save()

    const updated = await Complaint.findById(complaint._id)
      .populate("citizen", "name email avatar")
      .populate("assignedTo", "name email department role avatar")
      .populate("logs.updatedBy", "name role")

    // Socket.io real-time emit
    try {
      const ioInstance = getIO()
      if (ioInstance) {
        ioInstance.emit("complaintUpdated", updated)
      }
    } catch (err) {
      console.error("Socket emit failed:", err.message)
    }

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: "Failed to update complaint status", error: error.message })
  }
}

export const assignComplaintManual = async (req, res) => {
  try {
    const { workerId, notes } = req.body
    const complaint = await Complaint.findById(req.params.id)

    if (!complaint) {
      return res.status(404).json({ message: "Complaint not found" })
    }

    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Only administrators can manually re-assign staff." })
    }

    const worker = await User.findById(workerId)
    if (!worker || worker.role !== "staff") {
      return res.status(400).json({ message: "Invalid staff member ID" })
    }

    complaint.assignedTo = worker._id
    complaint.status = "assigned"
    complaint.logs.push({
      action: "assigned_manual",
      notes: notes || `Re-assigned manually to ${worker.name}.`,
      updatedBy: req.user._id
    })

    await complaint.save()

    const updated = await Complaint.findById(complaint._id)
      .populate("citizen", "name email avatar")
      .populate("assignedTo", "name email department role avatar")
      .populate("logs.updatedBy", "name role")

    try {
      const ioInstance = getIO()
      if (ioInstance) {
        ioInstance.emit("complaintUpdated", updated)
      }
    } catch (err) {
      console.error("Socket emit failed:", err.message)
    }

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: "Failed to manually assign complaint", error: error.message })
  }
}

export const triggerManualEscalationCheck = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." })
    }
    const result = await checkAndEscalate()
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}