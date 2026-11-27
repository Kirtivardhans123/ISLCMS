
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function resetPassword() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = process.env.RESET_EMAIL
      ?.trim().toLowerCase();

    const newPassword = process.env.RESET_PASSWORD;

    if (!email || !newPassword) {
      throw new Error("Email and password required");
    }

    if (
      newPassword.length < 12 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      throw new Error(
        "Password must have at least 12 characters and at most 72 bytes"
      );
    }

    const user = await User.findOne({ email });

    if (!user) {
      throw new Error("User not found");
    }

    user.password = await bcrypt.hash(newPassword, 12);

    await user.save();

    console.log("Password changed successfully!");
    console.log("Email:", user.email);
    console.log("Role:", user.role);

  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

resetPassword();
