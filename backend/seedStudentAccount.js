
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const Student = require("./models/Student");
const User = require("./models/User");

async function createStudentAccount() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    const email = "student@example.com";
    const password = process.env.TEST_STUDENT_PASSWORD;

    if (!password || password.length < 12 ||
        Buffer.byteLength(password, "utf8") > 72) {
      throw new Error(
        "Set a test password of 12 or more characters and at most 72 bytes"
      );
    }

    const existingUser = await User.findOne({
      email
    });

    if (existingUser) {
      throw new Error(
        "User already exists. No records changed."
      );
    }

    const existingStudent = await Student.findOne({
      $or: [
        { _id: "DEMO-STU-001" },
        { studentId: "DEMO-STU-001" },
        { email }
      ]
    });

    if (existingStudent) {
      throw new Error(
        "Student record already exists. Check it manually before linking."
      );
    }

    const student = await Student.create({
      _id: "DEMO-STU-001",
      studentId: "DEMO-STU-001",
      name: "Demo Student",
      email: email,
      department: "Computer Applications",
      currentSemester: 4,
      lifecycleStage: "ACADEMICS",
      attendancePercentage: 87,
      gpa: 8.4,
      riskStatus: "Low",
      lifeCycleIndex: 85,
      placementEligible: true
    });

    const hashedPassword = await bcrypt.hash(
      password,
      12
    );

    const user = await User.create({
      name: student.name,
      email: student.email,
      password: hashedPassword,
      role: "Student",
      studentId: student._id
    });

    console.log("Student account created successfully");
    console.log("Email:", user.email);
    console.log("Role:", user.role);
    console.log("Linked Student ID:", user.studentId);

  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
}

createStudentAccount();
