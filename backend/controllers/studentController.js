const Student = require("../models/Student");
const { updateStudentIntelligence } = require("../services/studentIntelligence");

// ➕ CREATE STUDENT
exports.createStudent = async (req, res) => {
  try {
    const {
      studentId,
      name,
      email,
      department,
      currentSemester,
      lifecycleStage
    } = req.body;

    if (
      typeof studentId !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      !studentId.trim() ||
      !name.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        message: "Student ID, name and email are required"
      });
    }

    const id = studentId.trim();
    const normalizedEmail = email.trim().toLowerCase();

    const existingStudent = await Student.findOne({
      $or: [
        { _id: id },
        { studentId: id },
        { email: normalizedEmail }
      ]
    });

    if (existingStudent) {
      return res.status(409).json({
        message: "Student ID or email already exists"
      });
    }

    const student = new Student({
      _id: id,
      studentId: id,
      name: name.trim(),
      email: normalizedEmail,
      department,
      currentSemester: Number(currentSemester),
      lifecycleStage: lifecycleStage || "ENROLLED",
      attendancePercentage: 0,
      gpa: 0,
      riskStatus: "Low",
      lifeCycleIndex: 0,
      placementEligible: false
    });

    await student.save();

    return res.status(201).json(student);

  } catch (error) {
    console.error("Create student error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Student ID or email already exists"
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: "Failed to create student"
    });
  }
};


// 📥 GET ALL STUDENTS
exports.getAllStudents = async (req, res) => {
  try {
    const students = await Student.find();
    res.status(200).json(students);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch students",
      error: err.message
    });
  }
};

// 📥 GET STUDENT BY ID
exports.getStudentById = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    res.status(200).json(student);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch student",
      error: err.message
    });
  }
};

// ✏️ UPDATE STUDENT
exports.updateStudent = async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // 🧠 Dynamic Risk & Intelligence Calculation after update
    await updateStudentIntelligence(req.params.id);

    // Refresh the student to get the updated fields
    const updatedStudent = await Student.findById(req.params.id);

    res.status(200).json(updatedStudent);
  } catch (err) {
    res.status(500).json({
      message: "Failed to update student",
      error: err.message
    });
  }
};

// 🗑️ DELETE STUDENT
exports.deleteStudent = async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.status(200).json({ message: "Student deleted successfully" });
  } catch (err) {
    res.status(500).json({
      message: "Failed to delete student",
      error: err.message
    });
  }
};
