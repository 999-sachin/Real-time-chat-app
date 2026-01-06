import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;
    if (!mongoURI || mongoURI.length < 10) {
      console.log("MongoDB URI not configured. Server will run without database.");
      return;
    }
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    console.log("Server will continue running without database connection");
    // Don't exit - let server run without DB for now
  }
};