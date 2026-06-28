import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

const protect = async (req, res, next) => {
  let token;

  // 1. Check for the Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    
    try {
      // 2. Extract the token
      token = req.headers.authorization.split(" ")[1];

      // 3. Verify the token (This is the "Dangerous" line that needs the try block)
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // 4. Attach user to request (excluding the password for safety)
      req.user = await User.findById(decoded.id).select("-password");

      // 5. Success! Move to the Controller
      next();

    } catch (error) {
      // LOGIC: If the token is expired, fake, or the secret changed, we land here.
      console.error("Token Verification Error:", error.message);
      
      return res.status(401).json({ 
        message: "Not authorized, token failed",
        error: error.message // Optional: helpful for debugging
      });
    }
    
  } else {
    // LOGIC: If no token was provided at all
    return res.status(401).json({ message: "Not authorized, no token found" });
  }
};

export default protect;