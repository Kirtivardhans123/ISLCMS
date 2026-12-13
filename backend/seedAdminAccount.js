
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    const email = "admin@example.com";
    const password = process.env.TEST_ADMIN_PASSWORD;

    if (!password || password.length < 12 ||
        Buffer.byteLength(password, "utf8") > 72) {
      throw new Error("Invalid password length");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new Error("Account already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: "Interegrated student life cycle management system Administrator",
      email: email,
      password: hashedPassword,
      role: "Admin"
    });

    console.log("Admin created successfully!");
    console.log("Email:", email);
    console.log("Role: Admin");

  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();
