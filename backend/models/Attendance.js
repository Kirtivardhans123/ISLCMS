const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({

  courseId: mongoose.Schema.Types.ObjectId,
  markedBy: mongoose.Schema.Types.ObjectId,
  studentId: {
    type: String,
    ref: "Student",
    required: true
  },

  date: {
    type: Date,
    required: true
  },

  subject: {
    type: String, // e.g., "Mathematics", "Science"
    required: true
  },

  status: {
    type: String,
    enum: ["Present", "Absent"],
    required: true
  }

}, {
  timestamps: true
});

attendanceSchema.index({ courseId: 1, studentId: 1, date: 1 }, { unique: true, partialFilterExpression: { courseId: { $type: "objectId" } } });

module.exports = mongoose.model("Attendance", attendanceSchema);
