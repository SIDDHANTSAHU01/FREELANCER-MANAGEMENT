import mongoose from "mongoose";

export const connectDB = async (uri = process.env.MONGODB_URI || process.env.MONGO_URI) => {
  if (!uri) {
    throw new Error("MONGODB_URI is not configured in environment variables.");
  }
  const conn = await mongoose.connect(uri);
  console.log(`[DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};
