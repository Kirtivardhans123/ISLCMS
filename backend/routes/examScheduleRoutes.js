
const express = require("express");

const router = express.Router();

const authMiddleware = require(
  "../middleware/authMiddleware"
);

const {
  createSchedule,
  getAllSchedules,
  updateSchedule,
  cancelSchedule,
  getMySchedule
} = require("../controllers/examScheduleController");

router.get(
  "/my-schedule",
  authMiddleware(["Student"]),
  getMySchedule
);

router.get(
  "/",
  authMiddleware(["Admin"]),
  getAllSchedules
);

router.post(
  "/",
  authMiddleware(["Admin"]),
  createSchedule
);

router.put(
  "/:id",
  authMiddleware(["Admin"]),
  updateSchedule
);

router.patch(
  "/:id/cancel",
  authMiddleware(["Admin"]),
  cancelSchedule
);

module.exports = router;
