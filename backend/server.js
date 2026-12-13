require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("node:path");

// ── Existing Routes ──────────────────────────────────────────────────
const studentRoutes = require("./routes/studentRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const marksRoutes = require("./routes/marksRoutes");
const authRoutes = require("./routes/authRoutes");
const riskRoutes = require("./routes/riskRoutes");
const alumniRoutes = require("./routes/alumniRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const studentPortalRoutes = require("./routes/studentPortalRoutes");
const studentAccountRoutes = require("./routes/studentAccountRoutes");
const examScheduleRoutes = require("./routes/examScheduleRoutes");


// ── New Module Routes ────────────────────────────────────────────────
const leadRoutes = require("./routes/leadRoutes");
const admissionRoutes = require("./routes/admissionRoutes");
const courseRoutes = require("./routes/courseRoutes");
const examRoutes = require("./routes/examRoutes");
const feeRoutes = require("./routes/feeRoutes");
const placementRoutes = require("./routes/placementRoutes");
const hostelRoutes = require("./routes/hostelRoutes");
const announcementRoutes = require("./routes/announcementRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");

const app = express();

// ── Middleware ───────────────────────────────────────────────────────
app.disable("x-powered-by");
const legacyHost = process.env.RENDER_EXTERNAL_HOSTNAME === "slcms.onrender.com";
if (legacyHost) {
  app.get("/healthz", (req, res) => res.sendStatus(200));
  app.use((req, res) => res.redirect(308, "https://islcms.onrender.com" + req.originalUrl));
}
app.use(express.json());

app.get("/healthz", (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});

// ── Existing API Routes ───────────────────────────────────────────────
app.use("/api/students", studentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/marks", marksRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/risk", riskRoutes);
app.use("/api/alumni", alumniRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/student-portal", studentPortalRoutes);
app.use("/api/student-accounts", studentAccountRoutes);
app.use("/api/exam-schedules", examScheduleRoutes);

// ── New Module API Routes ─────────────────────────────────────────────
app.use("/api/leads", leadRoutes);
app.use("/api/admissions", admissionRoutes);
app.get("/api/session", require("./middleware/authMiddleware")(), (req, res) => {
  res.set("Cache-Control", "no-store").sendStatus(204);
});
app.use("/api/faculty", require("./routes/facultyRoutes"));
app.use("/api/courses", courseRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/placements", placementRoutes);
app.use("/api/hostel", hostelRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/analytics", analyticsRoutes);

app.use("/api", (req, res) => res.status(404).json({ message: "Unknown API route" }));

const webRoot = path.resolve(__dirname, "../frontend/frontend-app/dist/frontend-app/browser");
app.use(express.static(webRoot));
app.get("/{*route}", (req, res, next) => {
  if (path.extname(req.path) || !req.accepts("html")) return next();
  res.sendFile(path.join(webRoot, "index.html"));
});

async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET?.trim()) {
    throw new Error("MONGO_URI and JWT_SECRET are required");
  }
  if (process.env.NODE_ENV === "production") {
    if (process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET needs at least 32 characters");
    require("node:fs").accessSync(path.join(webRoot, "index.html"));
  }
  if (!legacyHost) await mongoose.connect(process.env.MONGO_URI);
  const port = Number(process.env.PORT || 3000);
  app.listen(port, "0.0.0.0", () => console.log("ISLCMS listening on port", port));
}

if (require.main === module) {
  start().catch(error => {
    console.error("Startup failed:", error instanceof mongoose.Error || error.name.startsWith("Mongo")
      ? "Check MongoDB connection and network access" : error.message);
    process.exit(1);
  });
}
module.exports = app;
