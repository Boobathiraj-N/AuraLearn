
const mongoose = require("mongoose");

const Course = require("../models/Course");
const CourseKnowledge = require("../models/CourseKnowledge");

const {
  ingestCourseKnowledge,
} = require("../services/courseKnowledgeIngestion.service");

const {
  askCourseKnowledge,
} = require("../services/courseKnowledgeQuery.service");

// ADMIN: CREATE OR UPDATE COURSE KNOWLEDGE
const saveCourseKnowledge = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const {
      targetAudience,
      prerequisites,
      skillsCovered,
      learningOutcomes,
      careerPaths,
      faqs,
      salesTalkingPoints,
      supportInformation,
    } = req.body;

    const arrayFields = {
      targetAudience,
      prerequisites,
      skillsCovered,
      learningOutcomes,
      careerPaths,
      faqs,
      salesTalkingPoints,
      supportInformation,
    };

    for (const [field, value] of Object.entries(arrayFields)) {
      if (value !== undefined && !Array.isArray(value)) {
        return res.status(400).json({
          success: false,
          message: `${field} must be an array`,
        });
      }
    }

    const knowledge = await CourseKnowledge.findOneAndUpdate(
      { courseId },
      {
        $set: {
          ...(targetAudience !== undefined && { targetAudience }),
          ...(prerequisites !== undefined && { prerequisites }),
          ...(skillsCovered !== undefined && { skillsCovered }),
          ...(learningOutcomes !== undefined && { learningOutcomes }),
          ...(careerPaths !== undefined && { careerPaths }),
          ...(faqs !== undefined && { faqs }),
          ...(salesTalkingPoints !== undefined && { salesTalkingPoints }),
          ...(supportInformation !== undefined && { supportInformation }),
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    const ingestionResult = await ingestCourseKnowledge(courseId);

    return res.status(200).json({
      success: true,
      message: "Course knowledge saved and indexed successfully",
      data: {
        knowledge,
        ingestion: ingestionResult,
      },
    });
  } catch (error) {
    next(error);
  }
};

// SALES / SUPPORT: ASK COURSE KNOWLEDGE AI
const askCourseKnowledgeAI = async (req, res, next) => {
  try {
    const { question } = req.body || {};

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

    const team = req.user.role;

    const result = await askCourseKnowledge({
      question: question.trim(),
      team,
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
  saveCourseKnowledge,
  askCourseKnowledgeAI,
};
