/**
 * ============================================================================
 * GROUP 6 BACKEND SERVER ENTRYPOINT
 * ============================================================================
 * Khởi chạy:
 * - Express REST API (Auth, Technician Portal, Chat Support, Public Merge Hooks)
 * - Static Web UI (public/) theo đúng thiết kế Stitch của Technician Portal
 * - Background Workers: Node.js Event Watcher + Auto-Sweep Worker
 */
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./routes/auth");
const technicianRoutes = require("./routes/technician");
const chatRoutes = require("./routes/chat");
const publicRoutes = require("./routes/public");
const { startEventWatcher } = require("./workers/eventWatcher");
const { startAutoSweepWorker } = require("./workers/autoSweepWorker");

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Phục vụ giao diện web tĩnh (Technician Portal + file ảnh upload)
app.use(express.static(path.join(__dirname, "../public")));

// Gắn các nhóm API
app.use("/api/auth", authRoutes);
app.use("/api/technician", technicianRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/public", publicRoutes);

// Mặc định mở trang Login của Technician Portal
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "../public/login.html"));
});

app.listen(PORT, () => {
  console.log(`==========================================================`);
  console.log(`Group 6 Technician Portal & API running at: http://localhost:${PORT}`);
  console.log(`Network: ${process.env.NETWORK_NAME} | Contract: ${process.env.ERC20_CONTRACT_ADDRESS}`);
  console.log(`==========================================================`);

  // Khởi động 2 Worker chạy ngầm (Event Watcher & Auto-Sweep)
  startEventWatcher(10000);
  startAutoSweepWorker(15000);
});
