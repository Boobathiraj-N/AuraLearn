
const Course = require("../models/Course");
const CourseKnowledgeChunk = require("../models/CourseKnowledgeChunk");

const {
  generateEmbedding,
  generateSalesSupportAnswer,
} = require("./gemini.service");

const askCourseKnowledge = async ({ question, team }) => {
  // 1. Fetch all courses from MongoDB
  const allCourses = await Course.find(
    {},
    {
      title: 1,
      description: 1,
      category: 1,
      level: 1,
      price: 1,
      status: 1,
    }
  ).lean();

  // Only published courses for normal AI/RAG
  const publishedCourses = allCourses.filter(
    (course) => course.status === "published"
  );

  const searchText = question.toLowerCase();

  const normalizedQuestion = searchText
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const questionWords = normalizedQuestion.split(" ");

  // 2. Detect question types
  const isPriceQuestion =
    /\b(price|cost|fee|how much)\b/i.test(searchText);

  const isAvailabilityQuestion =
    /\b(available|availability|published|launched|enroll|enrollment|register|registration|join)\b/i.test(
      searchText
    );

    const isCourseListingQuestion =
      /\b(which|what|list|show|do we have|are there|any|find)\b/i.test(
        searchText
      ) &&
      /\b(course|courses|training|program|programs)\b/i.test(
        searchText
      );

  // 3. Match courses using title
  const stopWords = [
    "the",
    "and",
    "for",
    "with",
    "course",
    "complete",
  ];

  const exactTitleMatches = allCourses.filter((course) => {
    const normalizedTitle = course.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    return normalizedQuestion.includes(normalizedTitle);
  });

  // Exact title match gets priority
  const courseMatches = exactTitleMatches.length
    ? exactTitleMatches
    : allCourses.filter((course) => {
        const titleWords = course.title
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter(
            (word) =>
              word.length > 2 && !stopWords.includes(word)
          );

        return titleWords.some((word) =>
          questionWords.includes(word)
        );
      });

  // 4. Handle ambiguous course matches
  if (
    (isPriceQuestion || isAvailabilityQuestion) &&
    courseMatches.length > 1
  ) {
    return {
      answer: `Multiple courses matched your question: ${courseMatches
        .map((course) => course.title)
        .join(", ")}. Please specify the exact course name.`,
      sources: [],
    };
  }

  // 5. Handle unknown course in price/availability questions
  if (
    (isPriceQuestion ||
      (isAvailabilityQuestion && !isCourseListingQuestion)) &&
    courseMatches.length === 0
  ) {
    return {
      answer:
        "I couldn't find a matching course in AuraLearn's course records. Please check the course name.",
      sources: [],
    };
  }

  // 6. Handle deterministic price questions
  if (isPriceQuestion && courseMatches.length === 1) {
    const course = courseMatches[0];

    return {
      answer:
        course.price === 0
          ? `${course.title} is available for free.`
          : `The price of ${course.title} is ₹${course.price}.`,
      sources: [
        {
          courseId: course._id,
          sourceType: "live_course_data",
        },
      ],
    };
  }

  // 7. Handle deterministic availability questions
  if (
    isAvailabilityQuestion &&
    courseMatches.length === 1
  ) {
    const course = courseMatches[0];

  const availabilityMessage =
    course.status === "published"
      ? `Yes, students can enroll in ${course.title} right now.`
      : course.status === "draft"
        ? `${course.title} is not published yet, so enrollment is not available.`
        : `${course.title} is archived and enrollment is unavailable.`;
    return {
      answer: availabilityMessage,
      sources: [
        {
          courseId: course._id,
          sourceType: "live_course_data",
        },
      ],
    };
  }

  // Course discovery using live course data
  if (isCourseListingQuestion) {
    const searchKeywords = questionWords.filter(
      (word) =>
        word.length > 2 &&
        !stopWords.includes(word) &&
        ![
          "which",
          "what",
          "list",
          "show",
          "available",
          "have",
          "there",
          "any",
          "related",
          "training",
          "program",
          "programs",
          "course",
          "courses",
          "about",
        ].includes(word)
    );

    const matchedDiscoveryCourses = publishedCourses.filter((course) => {
      const courseText = `
        ${course.title}
        ${course.category}
      `.toLowerCase();

      return searchKeywords.some((keyword) =>
        courseText.includes(keyword)
      );
    });

    if (matchedDiscoveryCourses.length === 0) {
      return {
        answer:
          "I couldn't find any matching published courses in AuraLearn.",
        sources: [],
      };
    }

    const courseList = matchedDiscoveryCourses
      .map(
        (course) =>
          `${course.title} - ${
            course.price === 0 ? "Free" : `₹${course.price}`
          }`
      )
      .join("\n");

    return {
      answer: `Here are the matching courses available in AuraLearn:\n\n${courseList}`,
      sources: matchedDiscoveryCourses.map((course) => ({
        courseId: course._id,
        sourceType: "live_course_data",
      })),
    };
  }

  // 8. Match published courses for normal AI/RAG
  const publishedExactMatches = courseMatches.filter(
    (course) => course.status === "published"
  );

  const matchedCourses = publishedExactMatches.length
    ? publishedExactMatches
    : publishedCourses.filter((course) => {
        const titleWords = course.title
          .toLowerCase()
          .split(/\s+/)
          .filter(
            (word) =>
              word.length > 2 && !stopWords.includes(word)
          );

        return titleWords.some((word) =>
          questionWords.includes(word)
        );
      });

  // 9. Detect requested course level
  const requestedLevel = searchText.match(
    /\b(beginner|beginners|intermediate|advanced)\b/
  )?.[0];

  const levelMap = {
    beginner: "Beginner",
    beginners: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
  };

  const courses = matchedCourses.length > 0
    ? matchedCourses
    : requestedLevel
      ? publishedCourses.filter(
          (course) => course.level === levelMap[requestedLevel]
        )
      : publishedCourses;

  // 10. Prepare live course context
  const courseContext = courses
    .map(
      (course) => `
Course: ${course.title}
Description: ${course.description}
Category: ${course.category}
Level: ${course.level}
Price: ${course.price === 0 ? "Free" : `₹${course.price}`}
`
    )
    .join("\n");

  // 11. Generate question embedding
  const embedding = await generateEmbedding(
    question,
    "RETRIEVAL_QUERY"
  );

  // 12. Search relevant course knowledge
  const chunks = courses.length
    ? await CourseKnowledgeChunk.aggregate([
        {
          $vectorSearch: {
            index: "course_knowledge_vector_index",
            path: "embedding",
            queryVector: embedding,
            numCandidates: 100,
            limit: 5,
            filter: {
              courseId: {
                $in: courses.map((course) => course._id),
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            courseId: 1,
            chunkText: 1,
            score: { $meta: "vectorSearchScore" },
          },
        },
        {
          $match: {
            score: { $gte: 0.80 },
          },
        },
      ])
    : [];

  // 13. Prepare combined context
  const ragContext = chunks
    .map((chunk) => chunk.chunkText)
    .join("\n\n");

  const context = `
LIVE COURSE DATA:
${courseContext}

COURSE KNOWLEDGE:
${ragContext}
`;

  // 14. Generate AI answer
  const answer = await generateSalesSupportAnswer(
    question,
    context,
    team
  );

  // 15. Combine live course and RAG sources
  const sourceMap = new Map();

  // Add live course sources
  courses.forEach((course) => {
    sourceMap.set(course._id.toString(), {
      courseId: course._id,
      sourceType: "live_course_data",
    });
  });

  // Add RAG chunk sources
  chunks.forEach((chunk) => {
    const id = chunk.courseId.toString();

    sourceMap.set(id, {
      courseId: chunk.courseId,
      sourceType: "course_knowledge",
      score: chunk.score,
    });
  });

  return {
    answer,
    sources: Array.from(sourceMap.values()),
  };
};

module.exports = {
  askCourseKnowledge,
};
