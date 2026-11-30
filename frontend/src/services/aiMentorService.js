import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const askAIMentor = async ({
  courseId,
  lessonId,
  question,
}) => {
  const token = localStorage.getItem("authToken");

  const response = await axios.post(
    `${API_URL}/rag/ask`,
    {
      courseId,
      lessonId,
      question,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};