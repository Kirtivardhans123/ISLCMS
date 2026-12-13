const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
router.use(authMiddleware(["Admin"]));
const c = require("../controllers/announcementController");

router.get("/", c.getAllAnnouncements);
router.post("/", c.createAnnouncement);
router.put("/:id", c.updateAnnouncement);
router.delete("/:id", c.deleteAnnouncement);

module.exports = router;
