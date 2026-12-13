const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


// ➕ Register User
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Use a password of at least 8 characters and at most 72 bytes"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "Student"
    });

    return res.status(201).json({
      message: "User registered successfully",
      userId: user._id,
      role: user.role
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "User already exists"
      });
    }

    return res.status(500).json({
      message: "Registration failed"
    });
  }
};


// 🔐 Login User
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      user.password
    );

    if (!validPassword) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "Account deactivated. Contact administrator."
      });
    }

    const now = Math.floor(Date.now() / 1000);
    const deadline = user.accessExpiresAt
      ? Math.floor(user.accessExpiresAt.getTime() / 1000)
      : now + 86400;
    if (deadline <= now) {
      return res.status(403).json({ message: "Temporary access expired" });
    }

    const token = jwt.sign(
      {
        exp: Math.min(deadline, now + 86400),
        id: user._id,
        role: user.role,
        tokenVersion: user.tokenVersion ?? 0
      },
      process.env.JWT_SECRET
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.studentId
      }
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Login failed"
    });
  }
};


