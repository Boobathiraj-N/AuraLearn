const mongoose = require("mongoose");

const LessonChunk = require("../models/LessonChunk");
const {
  generateEmbedding,
  generateAnswer,
} = require("./gemini.service");

const askLessonMentor = async ({
  courseId,
  lessonId,
  question,
}) => {
  // 1. Generate question embedding
  const questionEmbedding = await generateEmbedding(
    question,
    "RETRIEVAL_QUERY"
  );

  // 2. Search relevant lesson chunks
  const chunks = await LessonChunk.aggregate([
    {
      $vectorSearch: {
        index: "lesson_chunks_vector_index",
        path: "embedding",
        queryVector: questionEmbedding,
        numCandidates: 40,
        limit: 4,
        filter: {
          courseId: new mongoose.Types.ObjectId(courseId),
          lessonId: new mongoose.Types.ObjectId(lessonId),
          sourceType: "manual",
        },
      },
    },
    {
      $project: {
        chunkText: 1,
        score: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ]);

  // 3. No lesson content available
  if (!chunks.length) {
    return {
      answer:
        "This topic is not covered in the current lesson material.",
      sources: [],
    };
  }

  // 4. Prepare context
  const context = chunks
    .map((chunk, index) => {
      return `Source ${index + 1}:\n${chunk.chunkText}`;
    })
    .join("\n\n");

  // 5. Generate grounded answer
  const answer = await generateAnswer(question, context);

  return {
    answer,
    sources: chunks.map((chunk) => ({
      chunkText: chunk.chunkText,
      score: chunk.score,
    })),
  };
};

module.exports = {
  askLessonMentor,
};