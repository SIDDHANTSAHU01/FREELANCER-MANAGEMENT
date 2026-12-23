import http from "http";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import { createApp, getAllowedOrigins } from "./app.js";
import { initSocket } from "./socket.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  const app = createApp();
  const server = http.createServer(app);
  initSocket(server, getAllowedOrigins());

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] TalentBridge API & Socket.IO listening on http://localhost:${PORT}`);
  });
};

startServer().catch((err) => {
  console.error("[Server] Fatal startup error:", err.message);
  process.exit(1);
});
