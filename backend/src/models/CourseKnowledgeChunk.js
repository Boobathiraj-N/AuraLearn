
const mongoose = require("mongoose");

const courseKnowledgeChunkSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true,
    },

    chunkIndex: {
      type: Number,
      required: true,
    },

    chunkText: {
      type: String,
      required: true,
      trim: true,
    },

    embedding: {
      type: [Number],
      required: true,
      validate: {
        validator: (value) => value.length === 768,
        message: "Embedding must contain exactly 768 dimensions",
      },
    },
  },
  {
    timestamps: true,
    collection: "course_knowledge_chunks",
  }
);

courseKnowledgeChunkSchema.index(
  { courseId: 1, chunkIndex: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "CourseKnowledgeChunk",
  courseKnowledgeChunkSchema
);
