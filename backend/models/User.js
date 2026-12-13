
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  password: {
    type: String,
    required: true
  },

  role: {
    type: String,
    enum: ["Admin", "Student", "Alumni", "Faculty"],
    default: "Student"
  },

  studentId: {
    type: String,
    ref: "Student"
  },

  isActive: {
    type: Boolean,
    default: true
  },

  // Only temporary logins have a deadline. MongoDB removes them asynchronously.
  accessExpiresAt: { type: Date, expires: 0 },

  tokenVersion: {
    type: Number,
    default: 0
  },

  isAlumni: {
    type: Boolean,
    default: false
  },

  company: String,
  jobRole: String,
  batch: String,
  linkedin: String

}, {
  timestamps: true
});

userSchema.index(
  { studentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      studentId: { $type: "string" }
    }
  }
);

module.exports = mongoose.model("User", userSchema);
