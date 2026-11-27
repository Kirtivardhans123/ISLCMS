
const Student = require("../models/Student");
const User = require("../models/User");
const bcrypt = require("bcryptjs");

function validPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 12 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

function handleError(res, error) {
  console.error(error.message);

  if (error.code === 11000) {
    return res.status(409).json({
      message: "Student ID, email or account already exists"
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: error.message
    });
  }

  return res.status(500).json({
    message: "Operation failed"
  });
}


// CREATE STUDENT AND LOGIN ACCOUNT

exports.createStudentWithAccount = async (req, res) => {
  let createdStudent = null;

  try {
    const {
      studentId,
      name,
      email,
      department,
      currentSemester,
      lifecycleStage,
      password
    } = req.body;

    if (
      typeof studentId !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof department !== "string" ||
      !studentId.trim() ||
      !name.trim() ||
      !email.trim() ||
      !department.trim()
    ) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    if (!validPassword(password)) {
      return res.status(400).json({
        message: "Password must contain at least 12 characters and at most 72 bytes"
      });
    }

    const id = studentId.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const semester = Number(currentSemester);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Invalid email address"
      });
    }

    if (!Number.isInteger(semester) || semester < 1) {
      return res.status(400).json({
        message: "Invalid semester"
      });
    }

    const existingStudent = await Student.findOne({
      $or: [
        { _id: id },
        { studentId: id },
        { email: normalizedEmail }
      ]
    });

    if (existingStudent) {
      return res.status(409).json({
        message: "Student already exists. Use Link Existing Student."
      });
    }

    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { studentId: id }
      ]
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Login account already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    createdStudent = await Student.create({
      _id: id,
      studentId: id,
      name: name.trim(),
      email: normalizedEmail,
      department: department.trim(),
      currentSemester: semester,
      lifecycleStage: lifecycleStage || "ENROLLED",
      attendancePercentage: 0,
      gpa: 0,
      riskStatus: "Low",
      lifeCycleIndex: 0,
      placementEligible: false
    });

    const user = await User.create({
      name: createdStudent.name,
      email: normalizedEmail,
      password: hashedPassword,
      role: "Student",
      studentId: createdStudent._id,
      isActive: true,
      tokenVersion: 0
    });

    return res.status(201).json({
      message: "Student and login account created successfully",
      student: createdStudent,
      account: {
        id: user._id,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        isActive: user.isActive
      }
    });

  } catch (error) {
    if (createdStudent) {
      console.error(error.message);

      return res.status(500).json({
        message: "Student record saved, but account creation could not be confirmed. Check accounts and use Link Existing Student if needed.",
        studentId: createdStudent._id
      });
    }

    return handleError(res, error);
  }
};


// CREATE LOGIN FOR EXISTING STUDENT

exports.linkExistingStudent = async (req, res) => {
  try {
    const { studentId, password } = req.body;

    if (
      typeof studentId !== "string" ||
      !studentId.trim() ||
      !validPassword(password)
    ) {
      return res.status(400).json({
        message: "Valid student ID and password required"
      });
    }

    const student = await Student.findOne({
      studentId: studentId.trim()
    });

    if (!student) {
      return res.status(404).json({
        message: "Student record not found"
      });
    }

    const email = student.email.trim().toLowerCase();

    const existingAccount = await User.findOne({
      $or: [
        { email },
        { studentId: student._id }
      ]
    });

    if (existingAccount) {
      return res.status(409).json({
        message: "An account already exists for this email or student. Verify it before linking."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: student.name,
      email,
      password: hashedPassword,
      role: "Student",
      studentId: student._id,
      isActive: true,
      tokenVersion: 0
    });

    return res.status(201).json({
      message: "Student login account created and linked"
    });

  } catch (error) {
    return handleError(res, error);
  }
};


// GET ALL STUDENT ACCOUNTS

exports.getStudentAccounts = async (req, res) => {
  try {
    const accounts = await User.find({
      role: "Student"
    })
      .select("name email studentId isActive createdAt")
      .sort({ createdAt: -1 });

    return res.json(accounts);

  } catch (error) {
    return handleError(res, error);
  }
};


// RESET STUDENT PASSWORD

exports.resetStudentPassword = async (req, res) => {
  try {
    const { password } = req.body;

    if (!validPassword(password)) {
      return res.status(400).json({
        message: "Password must contain at least 12 characters and at most 72 bytes"
      });
    }

    if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        message: "Invalid account ID"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "Student"
      },
      {
        $set: { password: hashedPassword },
        $inc: { tokenVersion: 1 }
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        message: "Student account not found"
      });
    }

    return res.json({
      message: "Password reset successfully"
    });

  } catch (error) {
    return handleError(res, error);
  }
};


// ACTIVATE OR DEACTIVATE ACCOUNT

exports.updateAccountStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "Invalid account status"
      });
    }

    if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        message: "Invalid account ID"
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "Student"
      },
      {
        $set: { isActive },
        $inc: { tokenVersion: 1 }
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        message: "Student account not found"
      });
    }

    return res.json({
      message: isActive
        ? "Account activated successfully"
        : "Account deactivated successfully"
    });

  } catch (error) {
    return handleError(res, error);
  }
};
