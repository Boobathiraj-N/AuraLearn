
import authAPI from "./authService";

// Ask Course Knowledge AI
export const askCourseKnowledgeAI = async (question) => {
  const response = await authAPI.post("/course-knowledge/ask", {
    question,
  });

  return response.data;
};
