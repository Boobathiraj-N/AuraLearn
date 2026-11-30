
const mongoose = require("mongoose");

const {
  ingestLessonContent,
} = require("../services/lessonIngestion.service");

const Enrollment = require("../models/Enrollment");

const {
  askLessonMentor,
} = require("../services/ragQuery.service");

// ADMIN: INGEST LESSON NOTES
const ingestLesson = async (req, res, next) => {
  try {
    const { courseId, lessonId, notes } = req.body;

    // Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(courseId) ||
      !mongoose.Types.ObjectId.isValid(lessonId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid courseId or lessonId",
      });
    }

    // Validate notes
    if (!notes || typeof notes !== "string" || !notes.trim()) {
      return res.status(400).json({
        success: false,
        message: "Lesson notes are required",
      });
    }

    if (notes.length > 100000) {
      return res.status(413).json({
        success: false,
        message: "Lesson notes cannot exceed 100,000 characters",
      });
    }

    const result = await ingestLessonContent({
      courseId,
      lessonId,
      notes,
    });

    return res.status(200).json({
      success: true,
      message: "Lesson content successfully indexed",
      data: result,
    });
  } catch (error) {
    if (error.message === "Lesson not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    if (
      error.message === "Lesson does not belong to this course" ||
      error.message === "Lesson notes cannot be empty"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

// STUDENT: ASK AI MENTOR
const askMentor = async (req, res, next) => {
  try {
    const { courseId, lessonId, question } = req.body;

    // Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(courseId) ||
      !mongoose.Types.ObjectId.isValid(lessonId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid courseId or lessonId",
      });
    }

    // Validate question
    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Question is required (maximum 2000 characters)",
      });
    }

    // Verify active/completed enrollment
    const enrollment = await Enrollment.findOne({
    student: req.user.id,
    course: courseId,
    status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course",
      });
    }

    // Get AI Mentor answer
    const result = await askLessonMentor({
      courseId,
      lessonId,
      question: question.trim(),
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  ingestLesson,
  askMentor,
};
