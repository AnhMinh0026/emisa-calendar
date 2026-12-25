"use strict";

// ─────────────────────────────────────────────
// 1. Load biến môi trường từ file .env (chỉ áp dụng cho biến chưa được set bởi OS/Render)
//    (Phải gọi TRƯỚC KHI import bất kỳ module nào dùng process.env)
// ─────────────────────────────────────────────
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const campaignRoutes = require("./routes/campaignRoutes");
const settingRoutes = require("./routes/settingRoutes");
const studentRoutes = require("./routes/studentRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const makeupServiceRoutes = require("./routes/makeupServiceRoutes");

// ─────────────────────────────────────────────
// 2. Khởi tạo ứng dụng Express
// ─────────────────────────────────────────────
const app = express();

// ─────────────────────────────────────────────
// 3. Middleware cơ bản
// ─────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ─────────────────────────────────────────────
// 4. Health-check & API Routes
// ─────────────────────────────────────────────

// Endpoint health-check siêu nhẹ cho UptimeRobot & Render (KHÔNG truy vấn DB)
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Root health-check endpoint (tương thích ngược)
app.get("/", (_req, res) => {
  res.status(200).json({ message: "Emisa Calendar API is running!" });
});

// ── API Routes ──────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/settings", settingRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/feedbacks", feedbackRoutes);
app.use("/api/makeup-services", makeupServiceRoutes);

// 404 handler cho các route không tồn tại
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Không tìm thấy endpoint: ${req.method} ${req.originalUrl}`,
  });
});

// ─────────────────────────────────────────────
// 5. Global Error Handler (bắt mọi lỗi truyền qua next(err) hoặc async throw)
// ─────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  if (err.type === "entity.parse.failed" || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({
      success: false,
      message: "Dữ liệu JSON gửi lên không hợp lệ.",
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Dung lượng dữ liệu gửi lên vượt quá giới hạn cho phép (1MB).",
    });
  }

  console.error("[GlobalErrorHandler]", err);

  const statusCode = err.statusCode || err.status || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Lỗi server nội bộ." : err.message || "Yêu cầu không hợp lệ.",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// ─────────────────────────────────────────────
// 6. Khởi động server & Xử lý lỗi process / Graceful Shutdown
// ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
let server = null;
let isShuttingDown = false;

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`[Shutdown] Nhận tín hiệu ${signal}. Đang đóng server gọn gàng...`);

  const forceExitTimer = setTimeout(() => {
    console.error("[Shutdown] Quá thời gian chờ đóng kết nối, ép thoát process.");
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    console.log("[Shutdown] Đã đóng HTTP server và kết nối MongoDB.");
    process.exit(exitCode);
  } catch (err) {
    console.error("[Shutdown] Lỗi khi đóng server:", err);
    process.exit(1);
  }
};

process.on("unhandledRejection", (reason) => {
  console.error("[Process] Unhandled Rejection:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("[Process] Uncaught Exception:", error);
  gracefulShutdown("uncaughtException", 1);
});

process.on("SIGTERM", () => gracefulShutdown("SIGTERM", 0));
process.on("SIGINT", () => gracefulShutdown("SIGINT", 0));

const startServer = async () => {
  await connectDB();

  server = app.listen(PORT, () => {
    const env = process.env.NODE_ENV || "development";
    console.log(`Server is running at http://localhost:${PORT} [${env}]`);
    if (env !== "production") {
      console.warn(
        "[Config] NODE_ENV chưa phải 'production'. Hãy đặt NODE_ENV=production trên Render Dashboard."
      );
    }
  });
};

startServer();
