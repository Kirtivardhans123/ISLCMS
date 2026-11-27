
const User = require("../models/User");
const bcrypt = require("bcryptjs");

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword
    ) {
      return res.status(400).json({
        message: "Current and new passwords are required"
      });
    }

    if (
      newPassword.length < 12 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "New password must have at least 12 characters and at most 72 bytes"
      });
    }

    const user = await User.findOne({
      _id: req.user.id,
      role: "Student"
    });

    if (!user || user.isActive === false) {
      return res.status(403).json({
        message: "Student account unavailable"
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect"
      });
    }

    const samePassword = await bcrypt.compare(
      newPassword,
      user.password
    );

    if (samePassword) {
      return res.status(400).json({
        message: "New password must be different"
      });
    }

    const hashedPassword = await bcrypt.hash(
      newPassword,
      12
    );

    const result = await User.updateOne(
      {
        _id: user._id,
        password: user.password,
        isActive: { $ne: false }
      },
      {
        $set: {
          password: hashedPassword
        },
        $inc: {
          tokenVersion: 1
        }
      }
    );

    if (result.modifiedCount !== 1) {
      return res.status(409).json({
        message: "Account changed. Please login again."
      });
    }

    return res.status(200).json({
      message: "Password changed successfully. Please login again."
    });

  } catch (error) {
    console.error("Change password error:", error.message);

    return res.status(500).json({
      message: "Failed to change password"
    });
  }
};
