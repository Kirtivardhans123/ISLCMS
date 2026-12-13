
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Marks = require("../models/Marks");
const Exam = require("../models/Exam");
const Fee = require("../models/Fee");
const Announcement = require("../models/Announcement");
const Placement = require("../models/Placement");

exports.getAcademicDashboard = async (req, res) => {
  try {

    if (!req.user.studentId) {
      return res.status(404).json({
        message: "Student account is not linked"
      });
    }

    const student = await Student.findById(
      req.user.studentId
    ).select(
      "studentId name email department currentSemester " +
      "attendancePercentage gpa lifecycleStage placementEligible"
    ).lean();

    if (!student) {
      return res.status(404).json({
        message: "Student profile not found"
      });
    }

    const filter = {
      studentId: student.studentId
    };

    const [
      attendance,
      marks,
      exams,
      fees,
      announcements,
      placements
    ] = await Promise.all([

      Attendance.find(filter)
        .select("subject date status")
        .sort({ date: -1 })
        .lean(),

      Marks.find(filter)
        .select("subject marks")
        .sort({ createdAt: -1 })
        .lean(),

      Exam.find(filter)
        .select("courseCode semester grade gradePoints")
        .sort({ createdAt: -1 })
        .lean(),

      Fee.find(filter)
        .select("feeType netAmount status dueDate paidDate")
        .sort({ dueDate: 1 })
        .lean(),

      Announcement.find({
        isActive: true,
        department: { $in: ["All", "", null, student.department] },
        $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
        targetAudience: {
          $in: ["Student", "Students", "All"]
        }
      })
        .select("title body content message type createdAt isPinned")
        .sort({ isPinned: -1, createdAt: -1 })
        .lean(),

      Placement.find(filter)
        .select("companyName type status ctc stipend driveDate")
        .sort({ createdAt: -1 })
        .lean()

    ]);

    // Attendance calculation

    const subjectMap = new Map();

    let presentClasses = 0;

    for (const record of attendance) {

      const subject = record.subject || "General";

      if (!subjectMap.has(subject)) {
        subjectMap.set(subject, {
          subject,
          total: 0,
          present: 0
        });
      }

      const item = subjectMap.get(subject);

      item.total++;

      if (record.status === "Present") {
        item.present++;
        presentClasses++;
      }
    }

    const subjectAttendance =
      Array.from(subjectMap.values()).map(item => ({
        ...item,
        percentage: Math.round(
          item.present / item.total * 100
        )
      }));

    const attendancePercentage = attendance.length
      ? Math.round(
          presentClasses / attendance.length * 100
        )
      : null;

    // Fee calculation

    const totalFees = fees.reduce(
      (sum, fee) => sum + (Number(fee.netAmount) || 0),
      0
    );

    const paidFees = fees
      .filter(fee => fee.status === "Paid")
      .reduce(
        (sum, fee) => sum + (Number(fee.netAmount) || 0),
        0
      );

    const pendingFees = totalFees - paidFees;

    // Semester-wise academic performance

    const semesterMap = new Map();

    for (const exam of exams) {

      if (
        typeof exam.semester !== "number" ||
        typeof exam.gradePoints !== "number"
      ) continue;

      if (!semesterMap.has(exam.semester)) {
        semesterMap.set(exam.semester, {
          total: 0,
          count: 0
        });
      }

      const item = semesterMap.get(exam.semester);

      item.total += exam.gradePoints;
      item.count++;
    }

    const performance = Array.from(
      semesterMap.entries()
    ).map(([semester, item]) => ({
      semester,
      gpa: Number(
        (item.total / item.count).toFixed(2)
      )
    })).sort((a, b) => a.semester - b.semester);

    return res.status(200).json({
      success: true,

      student,

      summary: {
        attendancePercentage,
        totalClasses: attendance.length,
        presentClasses,
        gpa: student.gpa,
        totalFees,
        paidFees,
        pendingFees
      },

      subjectAttendance,
      attendance,
      marks,
      exams,
      fees,
      announcements: announcements.map(a => ({ ...a, content: a.body || a.content })),
      placements,
      performance
    });

  } catch (error) {

    console.error(
      "Academic dashboard error:",
      error.message
    );

    return res.status(500).json({
      message: "Unable to load academic dashboard"
    });

  }
};
