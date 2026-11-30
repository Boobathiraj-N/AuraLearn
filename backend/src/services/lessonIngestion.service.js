
const Lesson = require("../models/Lesson");
const Module = require("../models/Module");
const LessonChunk = require("../models/LessonChunk");

const { splitTextIntoChunks } = require("../utils/textChunker");
const { generateEmbedding } = require("./gemini.service");

const ingestLessonContent = async ({
  courseId,
  lessonId,
  notes,
}) => {
  // 1. Find lesson
  const lesson = await Lesson.findById(lessonId);

  if (!lesson) {
    throw new Error("Lesson not found");
  }

  // 2. Verify lesson belongs to the given course
  const module = await Module.findById(lesson.module);

  if (!module || module.course.toString() !== courseId.toString()) {
    throw new Error("Lesson does not belong to this course");
  }

  // 3. Split notes into chunks
  const chunks = splitTextIntoChunks(notes);

  if (chunks.length === 0) {
    throw new Error("Lesson notes cannot be empty");
  }

  const chunkDocuments = [];

  // 4. Generate embeddings
  for (let i = 0; i < chunks.length; i++) {
    const embedding = await generateEmbedding(
      chunks[i],
      "RETRIEVAL_DOCUMENT"
    );

    chunkDocuments.push({
      courseId,
      lessonId,
      sourceType: "manual",
      chunkIndex: i,
      chunkText: chunks[i],
      embedding,
    });
  }

  // 5. Update existing chunks or insert new chunks
  const operations = chunkDocuments.map((chunk) => ({
    updateOne: {
      filter: {
        lessonId,
        sourceType: "manual",
        chunkIndex: chunk.chunkIndex,
      },
      update: {
        $set: chunk,
      },
      upsert: true,
    },
  }));

  await LessonChunk.bulkWrite(operations);

  // 6. Remove outdated chunks if updated notes have fewer chunks
  await LessonChunk.deleteMany({
    lessonId,
    sourceType: "manual",
    chunkIndex: { $gte: chunks.length },
  });

  return {
    lessonId,
    chunksCreated: chunks.length,
  };
};

module.exports = {
  ingestLessonContent,
};
