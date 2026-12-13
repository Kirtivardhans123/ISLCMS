const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
router.use(authMiddleware(["Admin"]));
const { getAnalytics } = require("../controllers/analyticsController");

router.get("/", getAnalytics);

module.exports = router;
