
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  createStudentWithAccount,
  linkExistingStudent,
  getStudentAccounts,
  resetStudentPassword,
  updateAccountStatus
} = require("../controllers/studentAccountController");

router.use(authMiddleware(["Admin"]));

router.post("/create", createStudentWithAccount);

router.post("/link", linkExistingStudent);

router.get("/", getStudentAccounts);

router.patch("/:id/password", resetStudentPassword);

router.patch("/:id/status", updateAccountStatus);

module.exports = router;

