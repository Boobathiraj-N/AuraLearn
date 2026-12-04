
const mongoose = require("mongoose");

const courseKnowledgeSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      unique: true,
    },

    targetAudience: {
      type: [String],
      default: [],
    },

    prerequisites: {
      type: [String],
      default: [],
    },

    skillsCovered: {
      type: [String],
      default: [],
    },

    learningOutcomes: {
      type: [String],
      default: [],
    },

    careerPaths: {
      type: [String],
      default: [],
    },

    faqs: [
      {
        question: {
          type: String,
          required: true,
          trim: true,
        },
        answer: {
          type: String,
          required: true,
          trim: true,
        },
      },
    ],

    salesTalkingPoints: {
      type: [String],
      default: [],
    },

    supportInformation: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: "course_knowledge",
  }
);

module.exports = mongoose.model(
  "CourseKnowledge",
  courseKnowledgeSchema
);
