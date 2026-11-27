const Student = require("../models/Student");
const User = require("../models/User");

exports.getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("name email role studentId");

    if (!user || user.role !== "Student") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    if (!user.studentId) {
      return res.status(404).json({
        message: "Your account is not linked to a student record. Contact the administrator."
      });
    }

    const student = await Student.findById(
      user.studentId
    ).select(
      "name email studentId department " +
      "currentSemester lifecycleStage " +
      "attendancePercentage gpa placementEligible"
    );

    if (!student) {
      return res.status(404).json({
        message: "Student profile not found"
      });
    }

    return res.status(200).json({
      success: true,
      student
    });

  } catch (error) {
    console.error(error.message);

    return res.status(500).json({
      message: "Unable to fetch student profile"
    });
  }
};
