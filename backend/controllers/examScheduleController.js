
const ExamSchedule = require("../models/ExamSchedule");
const Student = require("../models/Student");

const allowedFields = [
  "courseCode",
  "subject",
  "department",
  "semester",
  "examDate",
  "startTime",
  "endTime",
  "room",
  "examType",
  "instructions",
  "status"
];

function getScheduleData(body) {
  return Object.fromEntries(
    allowedFields
      .filter(field => Object.hasOwn(body, field))
      .map(field => [field, body[field]])
  );
}

function validTime(start, end) {
  const pattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  return (
    typeof start === "string" &&
    typeof end === "string" &&
    pattern.test(start) &&
    pattern.test(end) &&
    start < end
  );
}

// ADMIN: Create examination schedule

exports.createSchedule = async (req, res) => {
  try {

    const data = getScheduleData(req.body);

    if (!validTime(data.startTime, data.endTime)) {
      return res.status(400).json({
        message: "Invalid examination timing"
      });
    }

    const schedule = await ExamSchedule.create(data);

    res.status(201).json({
      message: "Examination scheduled successfully",
      schedule
    });

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
};

// ADMIN: Get all schedules

exports.getAllSchedules = async (req, res) => {
  try {

    const schedules = await ExamSchedule.find()
      .sort({ examDate: 1, startTime: 1 });

    res.json(schedules);

  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch schedules"
    });
  }
};

// ADMIN: Update schedule

exports.updateSchedule = async (req, res) => {
  try {

    const schedule = await ExamSchedule.findById(
      req.params.id
    );

    if (!schedule) {
      return res.status(404).json({
        message: "Schedule not found"
      });
    }

    schedule.set(getScheduleData(req.body));

    if (!validTime(
      schedule.startTime,
      schedule.endTime
    )) {
      return res.status(400).json({
        message: "Invalid examination timing"
      });
    }

    await schedule.save();

    res.json({
      message: "Schedule updated successfully",
      schedule
    });

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
};

// ADMIN: Cancel examination

exports.cancelSchedule = async (req, res) => {
  try {

    const schedule = await ExamSchedule.findByIdAndUpdate(
      req.params.id,
      { status: "Cancelled" },
      { new: true, runValidators: true }
    );

    if (!schedule) {
      return res.status(404).json({
        message: "Schedule not found"
      });
    }

    res.json({
      message: "Examination cancelled successfully"
    });

  } catch (error) {
    res.status(400).json({
      message: "Unable to cancel examination"
    });
  }
};

// STUDENT: Get personal timetable

exports.getMySchedule = async (req, res) => {
  try {

    if (!req.user.studentId) {
      return res.status(404).json({
        message: "Student account is not linked"
      });
    }

    const student = await Student.findById(
      req.user.studentId
    );

    if (!student) {
      return res.status(404).json({
        message: "Student profile not found"
      });
    }

    const schedules = await ExamSchedule.find({
      department: student.department,
      semester: student.currentSemester,
      status: "Scheduled"
    })
    .sort({ examDate: 1, startTime: 1 });

    res.json(schedules);

  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch examination timetable"
    });
  }
};
