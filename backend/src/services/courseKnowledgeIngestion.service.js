
const Course = require("../models/Course");
const Module = require("../models/Module");
const Lesson = require("../models/Lesson");
const CourseKnowledge = require("../models/CourseKnowledge");
const CourseKnowledgeChunk = require("../models/CourseKnowledgeChunk");

const { splitTextIntoChunks } = require("../utils/textChunker");
const { generateEmbedding } = require("./gemini.service");

const ingestCourseKnowledge = async (courseId) => {
  // 1. Fetch course
  const course = await Course.findById(courseId);

  if (!course) {
    throw new Error("Course not found");
  }

  // 2. Fetch additional AI knowledge
  const knowledge = await CourseKnowledge.findOne({ courseId });

  if (!knowledge) {
    throw new Error("Course knowledge not found");
  }

  // 3. Fetch published modules
  const modules = await Module.find({
    course: courseId,
    status: "published",
  }).sort({ order: 1 });

  const moduleIds = modules.map((module) => module._id);

  // 4. Fetch published lessons
  const lessons = await Lesson.find({
    module: { $in: moduleIds },
    status: "published",
  }).sort({ order: 1 });

  // 5. Prepare course knowledge text
  const sections = [
    `Course Title: ${course.title}`,
    `Category: ${course.category}`,
    `Description: ${course.description}`,
    `Introduction: ${course.introduction}`,
    `Level: ${course.level}`,
    `Target Audience: ${knowledge.targetAudience.join(", ")}`,
    `Prerequisites: ${knowledge.prerequisites.join(", ")}`,
    `Skills Covered: ${knowledge.skillsCovered.join(", ")}`,
    `Learning Outcomes: ${knowledge.learningOutcomes.join(", ")}`,
    `Career Paths: ${knowledge.careerPaths.join(", ")}`,
    `Sales Talking Points: ${knowledge.salesTalkingPoints.join(", ")}`,
    `Support Information: ${knowledge.supportInformation.join(", ")}`,
  ];

  // 6. Add module and lesson information
  modules.forEach((module) => {
    sections.push(`Module: ${module.title}`);
    sections.push(`Module Description: ${module.description}`);

    const moduleLessons = lessons.filter(
      (lesson) => lesson.module.toString() === module._id.toString()
    );

    moduleLessons.forEach((lesson) => {
      sections.push(`Lesson: ${lesson.title}`);
      sections.push(`Lesson Description: ${lesson.description}`);
    });
  });

  // 7. Add FAQs
  knowledge.faqs.forEach((faq) => {
    sections.push(
      `Question: ${faq.question}\nAnswer: ${faq.answer}`
    );
  });

  const fullText = sections
    .filter(Boolean)
    .join("\n\n");

  // 8. Split into chunks
  const chunks = splitTextIntoChunks(fullText);

  if (!chunks.length) {
    throw new Error("Course knowledge content is empty");
  }

  // 9. Generate embeddings
  const chunkDocuments = [];

  for (let i = 0; i < chunks.length; i++) {
    const embedding = await generateEmbedding(
      chunks[i],
      "RETRIEVAL_DOCUMENT"
    );

    chunkDocuments.push({
      courseId,
      chunkIndex: i,
      chunkText: chunks[i],
      embedding,
    });
  }

  // 10. Save or update chunks
  const operations = chunkDocuments.map((chunk) => ({
    updateOne: {
      filter: {
        courseId,
        chunkIndex: chunk.chunkIndex,
      },
      update: {
        $set: chunk,
      },
      upsert: true,
    },
  }));

  await CourseKnowledgeChunk.bulkWrite(operations);

  // 11. Remove outdated chunks
  await CourseKnowledgeChunk.deleteMany({
    courseId,
    chunkIndex: { $gte: chunks.length },
  });

  return {
    courseId,
    chunksCreated: chunks.length,
  };
};

module.exports = {
  ingestCourseKnowledge,
};
