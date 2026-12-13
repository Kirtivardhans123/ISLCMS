
const express = require("express");

const router = express.Router();

const authMiddleware =
  require("../middleware/authMiddleware");

const {
  getMyProfile
} = require("../controllers/studentPortalController");

const {
  changePassword
} = require("../controllers/studentSecurityController");

const {
  getAcademicDashboard
} = require("../controllers/studentAcademicController");

router.get(
  "/profile",
  authMiddleware(["Student"]),
  getMyProfile
);

router.get(
  "/dashboard",
  authMiddleware(["Student"]),
  getAcademicDashboard
);

router.patch(
  "/change-password",
  authMiddleware(["Student", "Faculty"]),
  changePassword
);

module.exports = router;
