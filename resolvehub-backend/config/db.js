import mongoose from 'mongoose';

// The logic: 
// 1. We wrap the connection in a function so we can control when it starts.
// 2. We use 'async' because connecting to a DB takes time.
const connectDB = async () => {
  try {
    // The "Handshake": Sending a request to the database address
    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    // The "Safety Net": If the database is down, catch the error
    console.error(`❌ Error: ${error.message}`);
    process.exit(1); // Kill the app if DB fails
  } 
};

export default connectDB;