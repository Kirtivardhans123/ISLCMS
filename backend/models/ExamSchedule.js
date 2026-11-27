
const mongoose = require("mongoose");

const examScheduleSchema = new mongoose.Schema(
  {
    courseCode: {
      type: String,
      required: true,
      trim: true
    },

    subject: {
      type: String,
      required: true,
      trim: true
    },

    department: {
      type: String,
      required: true
    },

    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 10
    },

    examDate: {
      type: Date,
      required: true
    },

    startTime: {
      type: String,
      required: true
    },

    endTime: {
      type: String,
      required: true
    },

    room: {
      type: String,
      required: true
    },

    examType: {
      type: String,
      enum: ["Mid Term", "End Term", "Practical", "Internal"],
      default: "End Term"
    },

    instructions: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: ["Scheduled", "Completed", "Cancelled"],
      default: "Scheduled"
    }
  },
  { timestamps: true }
);

examScheduleSchema.index({
  department: 1,
  semester: 1,
  examDate: 1
});

module.exports = mongoose.model(
  "ExamSchedule",
  examScheduleSchema
);
