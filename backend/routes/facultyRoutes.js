const router = require("express").Router();
const bcrypt = require("bcryptjs");
const auth = require("../middleware/authMiddleware");
const User = require("../models/User");
const Course = require("../models/Course");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Announcement = require("../models/Announcement");
const { updateStudentIntelligence } = require("../services/studentIntelligence");

const admin = auth(["Admin"]);
const faculty = auth(["Faculty"]);
const validId = id => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
const invalid = res => res.status(400).json({ message: "Check the submitted details." });
const unavailable = res => res.status(403).json({ message: "Course or student unavailable." });
const eligible = { lifecycleStage: { $in: ["ENROLLED", "ACADEMICS", "GRADUATION_ELIGIBLE"] } };
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

router.get("/manage", admin, async (req, res) => {
  const [accounts, courses, students] = await Promise.all([
    User.find({ role: "Faculty" }, "name email isActive").sort({ name: 1 }),
    Course.find({ isActive: true }, "courseCode title department semester facultyId roster").sort({ courseCode: 1 }),
    Student.find(eligible, "studentId name department currentSemester").sort({ name: 1 })
  ]);
  res.json({ accounts, courses, students });
});

router.post("/accounts", admin, async (req, res) => {
  const { name, email, password } = req.body || {};
  if (typeof name !== "string" || !name.trim() || typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || typeof password !== "string" ||
      password.trim().length < 12 || Buffer.byteLength(password) > 72) return invalid(res);
  await User.create({ name, email: email.trim().toLowerCase(), role: "Faculty",
    password: await bcrypt.hash(password, 12) });
  res.status(201).json({ message: "Faculty account created." });
});

router.patch("/accounts/:id", admin, async (req, res) => {
  if (!validId(req.params.id) || typeof req.body?.isActive !== "boolean") return invalid(res);
  const result = await User.updateOne({ _id: req.params.id, role: "Faculty" },
    { $set: { isActive: req.body.isActive }, $inc: { tokenVersion: 1 } });
  if (!result.matchedCount) return invalid(res);
  res.json({ message: "Account updated." });
});

router.delete("/accounts/:id", admin, async (req, res) => {
  const { id } = req.params;
  const email = req.body?.email;
  if (!validId(id) || typeof email !== "string" || !email.trim()) return invalid(res);

  if (await Course.exists({ facultyId: id })) {
    return res.status(409).json({ message: "Reassign or unassign all courses before deleting this account." });
  }

  // Recheck the account identity and disabled state in the delete itself.
  const result = await User.deleteOne({
    _id: id, role: "Faculty", isActive: false, email: email.trim().toLowerCase()
  });
  if (result.deletedCount !== 1) {
    return res.status(409).json({ message: "Check the email and confirm the faculty account is disabled. Refresh and retry." });
  }
  res.json({ message: "Faculty account permanently deleted." });
});

router.put("/assignment/:id", admin, async (req, res) => {
  const { facultyId, roster } = req.body || {};
  if (!validId(req.params.id) || (facultyId !== "" && !validId(facultyId)) ||
      !Array.isArray(roster) || !roster.every(id => typeof id === "string")) return invalid(res);
  const teacher = facultyId && await User.findOne({ _id: facultyId, role: "Faculty", isActive: true });
  if (facultyId && !teacher) return invalid(res);
  if (await Student.countDocuments({ ...eligible, _id: { $in: roster } }) !== roster.length) return invalid(res);
  const course = await Course.findOneAndUpdate({ _id: req.params.id, isActive: true }, {
    facultyId: facultyId || null, facultyName: teacher?.name || "", facultyEmail: teacher?.email || "",
    roster, enrolledCount: roster.length
  });
  if (!course) return invalid(res);
  res.json({ message: "Assignment saved." });
});

router.get("/portal", faculty, async (req, res) => {
  const courses = await Course.find({ facultyId: req.user.id, isActive: true },
    "courseCode title department semester timetable").sort({ courseCode: 1 });
  const notices = await Announcement.find({
    isActive: true, targetAudience: { $in: ["Faculty", "All"] },
    department: { $in: ["All", "", null, ...courses.map(c => c.department)] },
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }]
  }, "title body createdAt isPinned").sort({ isPinned: -1, createdAt: -1 });
  res.json({ courses, notices, today: today() });
});

async function assigned(req, res, next) {
  if (!validId(req.params.id)) return invalid(res);
  const course = await Course.findOne({ _id: req.params.id, facultyId: req.user.id, isActive: true });
  if (!course) return unavailable(res);
  req.course = course;
  next();
}

router.get("/courses/:id", faculty, assigned, async (req, res) => {
  const students = await Student.find({ ...eligible, _id: { $in: req.course.roster } },
    "studentId name -_id").sort({ name: 1 });
  const records = await Attendance.find({ courseId: req.course._id,
    studentId: { $in: students.map(s => s.studentId) } }, "studentId date status -_id").lean();
  res.json({ students, records });
});

router.put("/courses/:id", faculty, assigned, async (req, res) => {
  const { studentId, date, status } = req.body || {};
  if (typeof studentId !== "string" || !["Present", "Absent"].includes(status) ||
      typeof date !== "string" || !/^20\d\d-\d\d-\d\d$/.test(date) || date > today() ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) return invalid(res);
  const student = await Student.findOne({ ...eligible, _id: { $in: req.course.roster }, studentId });
  if (!student) return unavailable(res);
  await Attendance.updateOne({ courseId: req.course._id, studentId, date: new Date(date) },
    { $set: { status, markedBy: req.user.id, subject: req.course.courseCode } },
    { upsert: true, runValidators: true });
  const [counts] = await Attendance.aggregate([
    { $match: { studentId } },
    { $group: { _id: null, percentage: { $avg: { $cond: [{ $eq: ["$status", "Present"] }, 100, 0] } } } }
  ]);
  await Student.updateOne({ _id: student._id }, { attendancePercentage: counts.percentage });
  await updateStudentIntelligence(student._id);
  res.json({ message: "Attendance saved." });
});

router.use((error, req, res, next) => {
  if (error.code === 11000) return res.status(409).json({ message: "Record already exists. Refresh and check." });
  console.error("Faculty request failed", error.name);
  res.status(500).json({ message: "Request failed. Refresh and check before retrying." });
});
module.exports = router;
