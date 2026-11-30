
const mongoose = require("mongoose");

const lessonChunkSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true,
    },

    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: true,
      index: true,
    },

    sourceType: {
      type: String,
      enum: ["manual", "youtube_transcript"],
      default: "manual",
      required: true,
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
    collection: "lesson_chunks",
  }
);

// Prevent duplicate chunk positions for the same source
lessonChunkSchema.index(
  { lessonId: 1, sourceType: 1, chunkIndex: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "LessonChunk",
  lessonChunkSchema
);
