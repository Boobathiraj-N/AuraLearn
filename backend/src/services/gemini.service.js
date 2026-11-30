
const { GoogleGenAI } = require("@google/genai");

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing in environment variables");
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Generate embedding for lesson content or student question
const generateEmbedding = async (text, taskType) => {
  try {
    const result = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: text,
      config: {
        taskType,
        outputDimensionality: 768,
      },
    });

    return result.embeddings[0].values;
  } catch (error) {
    console.error("Gemini embedding error:", error.message);
    throw error;
  }
};

const generateAnswer = async (question, context) => {
  const maxRetries = 2;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `
You are AuraLearn AI Mentor.

Answer using ONLY the lesson context below.
Explain in simple beginner-friendly language.
If the answer is unavailable, say:
"This topic is not covered in the current lesson material."

LESSON CONTEXT:
${context}

STUDENT QUESTION:
${question}
`,
      });

      return result.text;
    } catch (error) {
      const isTemporaryError =
        error.status === 503 ||
        error.status === 429 ||
        error.status >= 500;

      if (!isTemporaryError || attempt === maxRetries) {
        console.error("Gemini answer error:", error.message);
        throw error;
      }

      const delay = 2000 * Math.pow(2, attempt);

      console.log(
        `Gemini temporarily unavailable. Retrying in ${delay / 1000}s...`
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

module.exports = {
  generateEmbedding,
  generateAnswer,
};
