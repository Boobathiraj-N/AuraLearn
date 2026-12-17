const Course = require("../models/Course");
const Module = require("../models/Module");
const Lesson = require("../models/Lesson");
const CourseKnowledgeChunk = require("../models/CourseKnowledgeChunk");
const {
  generateEmbedding,
  generateSalesSupportAnswer,
} = require("./gemini.service");

const categoryMap = {
  "web development": "Web Development",
  "mobile app development": "Mobile App Development",
  programming: "Programming",
  "ai machine learning": "AI & Machine Learning",
  "artificial intelligence": "AI & Machine Learning",
  "machine learning": "AI & Machine Learning",
  "data science": "Data Science",
  "cyber security": "Cyber Security",
  cybersecurity: "Cyber Security",
  "ui ux design": "UI/UX Design",
  other: "Other",
  "ai ml": "AI & Machine Learning",
};

const detectCategory = (question) => {
  const normalized = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const aliases = Object.keys(categoryMap).sort(
    (a, b) => b.length - a.length
  );

  const matched = aliases.find((alias) =>
    normalized.includes(alias)
  );

  return matched ? categoryMap[matched] : null;
};

const detectLevel = (question) => {
  const normalizedQuestion = question.toLowerCase();

  if (/\b(beginner|beginners)\b/.test(normalizedQuestion)) {
    return "Beginner";
  }

  if (/\b(intermediate)\b/.test(normalizedQuestion)) {
    return "Intermediate";
  }

  if (/\b(advanced)\b/.test(normalizedQuestion)) {
    return "Advanced";
  }

  return null;
};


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

  // Detect total course count questions
const isTotalCourseCountQuestion =
  /\b(how many|count|number of|total)\b/i.test(question) &&
  /\b(courses|course)\b/i.test(question);

if (isTotalCourseCountQuestion) {
  const count = await Course.countDocuments({
    status: "published",
  });

  return {
    answer: `AuraLearn has ${count} published courses.`,
    sources: [],
  };
}

  // Detect category count questions
  const requestedCategory = detectCategory(question);

  const isCountQuestion =
    /\b(how many|count|number of|total)\b/i.test(question);

  if (requestedCategory && isCountQuestion) {
    const count = await Course.countDocuments({
      category: requestedCategory,
      status: "published",
    });

    return {
      answer: `AuraLearn has ${count} published ${requestedCategory} courses.`,
      sources: [],
    };
  }

  // Detect level count questions
    const requestedLevelForCount = detectLevel(question);

    if (requestedLevelForCount && isCountQuestion) {
      const count = await Course.countDocuments({
        level: requestedLevelForCount,
        status: "published",
      });

      return {
        answer: `AuraLearn has ${count} published ${requestedLevelForCount} courses.`,
        sources: [],
      };
    }

    // Detect free and paid course count questions
const isFreeCountQuestion =
  /\b(free courses|free course count|how many free)\b/i.test(question);

const isPaidCountQuestion =
  /\b(paid courses|paid course count|how many paid)\b/i.test(question);

if (isFreeCountQuestion || isPaidCountQuestion) {
  const filter = isFreeCountQuestion
    ? { price: 0 }
    : { price: { $gt: 0 } };

  const count = await Course.countDocuments({
    ...filter,
    status: "published",
  });

  const type = isFreeCountQuestion ? "free" : "paid";

  return {
    answer: `AuraLearn has ${count} published ${type} courses.`,
    sources: [],
  };
}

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

  // Detect module count questions
const isModuleCountQuestion =
  /\b(how many|count|number of|total)\b/i.test(question) &&
  /\b(module|modules)\b/i.test(question);

if (isModuleCountQuestion) {
  if (courseMatches.length === 0) {
    return {
      answer: "Please specify a valid AuraLearn course name.",
      sources: [],
    };
  }

  if (courseMatches.length > 1) {
    return {
      answer: `Multiple courses matched: ${courseMatches
        .map((course) => course.title)
        .join(", ")}. Please specify the exact course name.`,
      sources: [],
    };
  }

  const course = courseMatches[0];

  const moduleCount = await Module.countDocuments({
    course: course._id,
    status: "published",
  });

  return {
    answer: `${course.title} has ${moduleCount} published modules.`,
    sources: [],
  };
}

  // Detect module listing questions
  const isModuleListingQuestion =
    /\b(list|show|what are|which are|name)\b/i.test(question) &&
    /\b(module|modules)\b/i.test(question);

  if (isModuleListingQuestion) {
    if (courseMatches.length !== 1) {
      return {
        answer: "Please specify the exact course name.",
        sources: [],
      };
    }

    const course = courseMatches[0];

    const modules = await Module.find({
      course: course._id,
      status: "published",
    })
      .sort({ order: 1 })
      .select("title");

    if (!modules.length) {
      return {
        answer: `No published modules found in ${course.title}.`,
        sources: [],
      };
    }

    const moduleList = modules
      .map((module, index) => `${index + 1}. ${module.title}`)
      .join("\n");

    return {
      answer: `Published modules in ${course.title}:\n\n${moduleList}`,
      sources: [],
    };
  }

  // Detect lesson count questions
  const isLessonCountQuestion =
    /\b(how many|count|number of|total)\b/i.test(question) &&
    /\b(lesson|lessons)\b/i.test(question);

  if (isLessonCountQuestion) {
    if (courseMatches.length !== 1) {
      return {
        answer: "Please specify the exact course name.",
        sources: [],
      };
    }

    const course = courseMatches[0];

    const modules = await Module.find({
      course: course._id,
      status: "published",
    }).select("_id");

    const moduleIds = modules.map((module) => module._id);

    const lessonCount = await Lesson.countDocuments({
      module: { $in: moduleIds },
      status: "published",
    });

    return {
      answer: `${course.title} has ${lessonCount} published lessons.`,
      sources: [],
    };
  }

  // Detect lesson listing questions
  const isLessonListingQuestion =
    /\b(list|show|what are|which are|name)\b/i.test(question) &&
    /\b(lesson|lessons)\b/i.test(question);

  if (isLessonListingQuestion) {
    if (courseMatches.length !== 1) {
      return {
        answer: "Please specify the exact course name.",
        sources: [],
      };
    }

    const course = courseMatches[0];

    const modules = await Module.find({
      course: course._id,
      status: "published",
    }).sort({ order: 1 });

    const lessonGroups = [];

    for (const module of modules) {
      const lessons = await Lesson.find({
        module: module._id,
        status: "published",
      })
        .sort({ order: 1 })
        .select("title");

      if (lessons.length > 0) {
        lessonGroups.push(
          `${module.title}\n${lessons
            .map((lesson, index) => `${index + 1}. ${lesson.title}`)
            .join("\n")}`
        );
      }
    }

    if (lessonGroups.length === 0) {
      return {
        answer: `No published lessons found in ${course.title}.`,
        sources: [],
      };
    }

    return {
      answer: `Published lessons in ${course.title}:\n\n${lessonGroups.join("\n\n")}`,
      sources: [],
    };
  }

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
