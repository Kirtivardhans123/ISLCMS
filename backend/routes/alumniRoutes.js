const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");

const {
    getAlumni,
    getAlumniById,
    createAlumni,
    updateAlumni,
    deleteAlumni
} = require("../controllers/alumniController");

router.get("/", authMiddleware(["Admin"]), getAlumni);
router.get("/:id", authMiddleware(["Admin"]), getAlumniById);
router.post("/", authMiddleware(["Admin"]), createAlumni);
router.put("/:id", authMiddleware(["Admin"]), updateAlumni);
router.delete("/:id", authMiddleware(["Admin"]), deleteAlumni);

module.exports = router;
