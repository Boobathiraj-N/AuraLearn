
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

  // 2. Course not found: remove old chunks
  if (!course) {
    await CourseKnowledgeChunk.deleteMany({ courseId });

    return {
      courseId,
      chunksCreated: 0,
      status: "skipped",
      reason: "Course not found",
    };
  }

  // 3. Only published courses should be indexed
  if (course.status !== "published") {
    await CourseKnowledgeChunk.deleteMany({ courseId });

    return {
      courseId,
      chunksCreated: 0,
      status: "skipped",
      reason: "Course is not published",
    };
  }

  // 4. Fetch optional additional AI knowledge
  const knowledge = await CourseKnowledge.findOne({ courseId });

  // 5. Fetch published modules
  const modules = await Module.find({
    course: courseId,
    status: "published",
  }).sort({ order: 1 });

  const moduleIds = modules.map((module) => module._id);

  // 6. Fetch published lessons
  const lessons = await Lesson.find({
    module: { $in: moduleIds },
    status: "published",
  }).sort({ order: 1 });

  // 7. Prepare course content
  const sections = [];

  const addSection = (label, value) => {
    if (value && String(value).trim()) {
      sections.push(`${label}: ${String(value).trim()}`);
    }
  };

  const addArraySection = (label, values) => {
    if (Array.isArray(values) && values.length > 0) {
      addSection(label, values.join(", "));
    }
  };

  // Course information
  addSection("Course Title", course.title);
  addSection("Category", course.category);
  addSection("Description", course.description);
  addSection("Introduction", course.introduction);
  addSection("Level", course.level);

  // Optional additional AI knowledge
  if (knowledge) {
    addArraySection("Target Audience", knowledge.targetAudience);
    addArraySection("Prerequisites", knowledge.prerequisites);
    addArraySection("Skills Covered", knowledge.skillsCovered);
    addArraySection("Learning Outcomes", knowledge.learningOutcomes);
    addArraySection("Career Paths", knowledge.careerPaths);
    addArraySection("Sales Talking Points", knowledge.salesTalkingPoints);
    addArraySection("Support Information", knowledge.supportInformation);

    if (Array.isArray(knowledge.faqs)) {
      knowledge.faqs.forEach((faq) => {
        addSection(
          "FAQ",
          `Question: ${faq.question}\nAnswer: ${faq.answer}`
        );
      });
    }
  }

  // Module and lesson information
  modules.forEach((module) => {
    addSection("Module", module.title);
    addSection("Module Description", module.description);

    const moduleLessons = lessons.filter(
      (lesson) =>
        lesson.module.toString() === module._id.toString()
    );

    moduleLessons.forEach((lesson) => {
      addSection("Lesson", lesson.title);
      addSection("Lesson Description", lesson.description);
    });
  });

  // 8. Combine content
  const fullText = sections.join("\n\n");

  // 9. Split content into chunks
  const chunks = splitTextIntoChunks(fullText);

  // Remove old chunks if there is no content
  if (!chunks.length) {
    await CourseKnowledgeChunk.deleteMany({ courseId });

    return {
      courseId,
      chunksCreated: 0,
      status: "completed",
    };
  }

  // 10. Generate all embeddings before saving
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

  // 11. Upsert chunks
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

  // 12. Remove outdated chunks
  await CourseKnowledgeChunk.deleteMany({
    courseId,
    chunkIndex: { $gte: chunks.length },
  });

  return {
    courseId,
    chunksCreated: chunks.length,
    status: "completed",
  };
};

module.exports = {
  ingestCourseKnowledge,
};
