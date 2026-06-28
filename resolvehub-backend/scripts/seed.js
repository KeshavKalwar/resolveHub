import mongoose from "mongoose"
import dotenv from "dotenv"
import path from "path"
import bcrypt from "bcryptjs"
import User from "../models/user.model.js"
import Complaint from "../models/Complaint.model.js"
import { getVector } from "../services/duplicateDetector.js"

dotenv.config({ path: path.resolve(".env") })

const seedData = async () => {
  try {
    console.log("Connecting to Database at:", process.env.MONGO_URI)
    await mongoose.connect(process.env.MONGO_URI)
    console.log("✅ Connected to MongoDB Atlas")

    // Clear existing data
    await User.deleteMany({})
    await Complaint.deleteMany({})
    console.log("🧹 Cleared existing User and Complaint collections")

    // Generate hashed passwords
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash("password123", salt)

    // 1. Create Users
    const citizen = await User.create({
      name: "Mayank Citizen",
      email: "citizen@resolvehub.com",
      password: hashedPassword,
      role: "citizen",
      avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Mayank"
    })

    const staff1 = await User.create({
      name: "Officer Bob (Water)",
      email: "staff@resolvehub.com", // main staff quick login
      password: hashedPassword,
      role: "staff",
      department: "water",
      avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Bob"
    })

    const staff2 = await User.create({
      name: "Officer Alice (Sanitation)",
      email: "staff2@resolvehub.com",
      password: hashedPassword,
      role: "staff",
      department: "sanitation",
      avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Alice"
    })

    const staff3 = await User.create({
      name: "Officer John (Roads)",
      email: "staff3@resolvehub.com",
      password: hashedPassword,
      role: "staff",
      department: "roads",
      avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=John"
    })

    const admin = await User.create({
      name: "ResolveHub Administrator",
      email: "admin@resolvehub.com",
      password: hashedPassword,
      role: "admin",
      avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Admin"
    })

    console.log("👤 Created Citizens, Staff, and Administrators accounts successfully")

    // 2. Create sample complaints
    const complaintsData = [
      {
        title: "Major Pothole on Sector-4 Highway",
        description: "There is a massive pothole in the middle of Sector-4 highway. It has caused two flat tires this morning.",
        category: "roads",
        image: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?w=500",
        citizen: citizen._id,
        assignedTo: staff3._id,
        status: "assigned",
        location: {
          lat: 28.6189,
          lng: 77.2030,
          address: "Sector 4, New Delhi, India"
        },
        slaDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000), // 72 hours
        vectorEmbedding: getVector("There is a massive pothole in the middle of Sector-4 highway. It has caused two flat tires this morning."),
        imageAnalysis: {
          isValid: true,
          labels: ["road", "pavement", "crack"],
          confidence: 0.94,
          urgencyScore: 8.5,
          hazardDetected: true
        },
        logs: [
          {
            action: "created",
            notes: "Grievance submitted by citizen.",
            updatedBy: citizen._id
          },
          {
            action: "assigned",
            notes: `Automatically routed to ${staff3.name} based on lowest workload in Roads.`,
            updatedBy: admin._id
          }
        ]
      },
      {
        title: "Severe Sewage Leak and Overflow",
        description: "Raw sewage is overflowing from the main drain on 10th cross-street. Extremely unhygienic and smells awful.",
        category: "sanitation",
        image: "https://images.unsplash.com/photo-1584824486509-112e4181ff6b?w=500",
        citizen: citizen._id,
        assignedTo: staff2._id,
        status: "in_progress",
        location: {
          lat: 28.6012,
          lng: 77.2285,
          address: "10th Cross St, Delhi, India"
        },
        slaDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        vectorEmbedding: getVector("Raw sewage is overflowing from the main drain on 10th cross-street. Extremely unhygienic and smells awful."),
        imageAnalysis: {
          isValid: true,
          labels: ["water", "leak", "rubbish"],
          confidence: 0.88,
          urgencyScore: 9.5,
          hazardDetected: true
        },
        logs: [
          {
            action: "created",
            notes: "Grievance submitted by citizen.",
            updatedBy: citizen._id
          },
          {
            action: "assigned",
            notes: `Automatically routed to ${staff2.name}.`,
            updatedBy: admin._id
          },
          {
            action: "status_update: in_progress",
            notes: "Assigned staff dispatched resolution team to the location.",
            updatedBy: staff2._id
          }
        ]
      },
      {
        title: "Broken Water Pipeline Leak",
        description: "Fresh water is leaking from a ruptured main supply pipe. Wasting thousands of gallons of clean drinking water.",
        category: "water",
        image: "https://images.unsplash.com/photo-1542013936693-8848e574047a?w=500",
        citizen: citizen._id,
        assignedTo: staff1._id,
        status: "resolved",
        location: {
          lat: 28.6250,
          lng: 77.2150,
          address: "Connaught Place, New Delhi, Delhi, 110001"
        },
        slaDeadline: new Date(Date.now() - 10 * 60 * 60 * 1000), // Overdue but resolved
        vectorEmbedding: getVector("Fresh water is leaking from a ruptured main supply pipe. Wasting thousands of gallons of clean drinking water."),
        imageAnalysis: {
          isValid: true,
          labels: ["water", "leak", "pipes"],
          confidence: 0.91,
          urgencyScore: 6.0,
          hazardDetected: false
        },
        logs: [
          {
            action: "created",
            notes: "Grievance submitted by citizen.",
            updatedBy: citizen._id
          },
          {
            action: "assigned",
            notes: `Automatically routed to ${staff1.name}.`,
            updatedBy: admin._id
          },
          {
            action: "status_update: resolved",
            notes: "Pipe patch replaced. Water supply restored and leak stopped.",
            updatedBy: staff1._id
          }
        ]
      }
    ]

    await Complaint.create(complaintsData)
    console.log("📝 Seeded sample active and resolved Grievance entries")
    console.log("🎉 Seeding completed successfully!")
    process.exit(0)
  } catch (error) {
    console.error("❌ Seeding failed:", error.message)
    process.exit(1)
  }
}

seedData()
