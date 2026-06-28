import User from "../models/user.model.js"
import bcrypt from "bcryptjs"
import generateToken from "../utils/generateToken.js"

export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body

    const userExists = await User.findOne({ email })
    if (userExists) {
      return res.status(400).json({ message: "User exists" })
    }

    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || "citizen",
      department: department || undefined
    })

    res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        avatar: user.avatar
      }
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body

    const user = await User.findOne({ email })

    if (user && (await bcrypt.compare(password, user.password))) {
      res.json({
        token: generateToken(user._id),
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
          avatar: user.avatar
        }
      })
    } else {
      res.status(401).json({ message: "Invalid email or password" })
    }
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password")
    if (user) {
      res.json(user)
    } else {
      res.status(404).json({ message: "User not found" })
    }
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const mockSocialLogin = async (req, res) => {
  try {
    const { name, email, provider, avatar } = req.body

    if (!email || !name) {
      return res.status(400).json({ message: "Name and email are required for social login" })
    }

    let user = await User.findOne({ email })
    if (!user) {
      user = await User.create({
        name,
        email,
        avatar: avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`,
        password: Math.random().toString(36).slice(-8),
        role: email.includes("admin") ? "admin" : (email.includes("staff") ? "staff" : "citizen"),
        department: email.includes("staff") ? "roads" : undefined
      })
    }

    res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        avatar: user.avatar
      }
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const getStaffList = async (req, res) => {
  try {
    const staff = await User.find({ role: "staff" }).select("name email department")
    res.json(staff)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    if (req.body.name) user.name = req.body.name
    if (req.file) {
      user.avatar = req.file.path.startsWith("http")
        ? req.file.path
        : `/public/uploads/${req.file.filename}`
    }

    await user.save()
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      avatar: user.avatar
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
