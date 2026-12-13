const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");

const {
  markAttendance,
  getAttendanceByStudent
} = require("../controllers/attendanceController");

// POST → mark attendance
router.post("/", authMiddleware(["Admin"]), markAttendance);

// GET → attendance of one student
router.get("/:studentId", authMiddleware(["Admin"]), getAttendanceByStudent);

module.exports = router;
