
import { useState } from "react";
import { Bot, Send, User, BookOpen, Loader2 } from "lucide-react";
import { askCourseKnowledgeAI } from "../../services/courseKnowledgeService";

function CourseKnowledgeAI() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAsk = async (e) => {
    e.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || loading) return;

    setMessages((prev) => [
      ...prev,
      { role: "user", content: trimmedQuestion },
    ]);

    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await askCourseKnowledgeAI(trimmedQuestion);

      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          content: response.data?.answer || "No answer received.",
          sources: response.data?.sources || [],
        },
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to get AI response."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-content space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Course Knowledge AI
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Ask questions about AuraLearn courses and get AI-powered answers.
        </p>
      </div>

      <div className="flex min-h-[500px] flex-col rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center gap-3 border-b border-gray-100 p-4">
          <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
            <Bot size={22} />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">
              AuraLearn AI Assistant
            </h2>
            <p className="text-xs text-green-600">
              Course Knowledge Assistant
            </p>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="py-16 text-center">
              <Bot size={40} className="mx-auto mb-3 text-blue-500" />
              <h3 className="font-semibold text-gray-800">
                How can I help you?
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Ask about course price, skills, prerequisites, or availability.
              </p>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-3 ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {message.role === "ai" && (
                <div className="h-fit rounded-lg bg-blue-50 p-2 text-blue-600">
                  <Bot size={18} />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-xl p-4 ${
                  message.role === "user"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-50 text-gray-800"
                }`}
              >
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
                  {message.role === "user" ? (
                    <>
                      <User size={14} /> You
                    </>
                  ) : (
                    <>
                      <Bot size={14} /> AuraLearn AI
                    </>
                  )}
                </div>

                <p className="whitespace-pre-wrap text-sm leading-6">
                  {message.content}
                </p>

                {message.sources?.length > 0 && (
                  <div className="mt-4 border-t border-gray-200 pt-3">
                    <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-600">
                      <BookOpen size={14} />
                      Sources
                    </p>

                    {message.sources.map((source, sourceIndex) => (
                      <div
                        key={`${source.courseId}-${sourceIndex}`}
                        className="mb-1 text-xs text-gray-500"
                      >
                        Course ID: {source.courseId}
                        {source.sourceType && (
                          <span> · {source.sourceType}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {message.role === "user" && (
                <div className="h-fit rounded-lg bg-blue-600 p-2 text-white">
                  <User size={18} />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Loader2 size={18} className="animate-spin" />
              AI is thinking...
            </div>
          )}
        </div>

        {error && (
          <p className="px-4 text-sm text-red-500">{error}</p>
        )}

        <form
          onSubmit={handleAsk}
          className="flex gap-3 border-t border-gray-100 p-4"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about AuraLearn courses..."
            disabled={loading}
            className="min-w-0 flex-1 rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-gray-50"
          />

          <button
            type="submit"
            disabled={!question.trim() || loading}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={16} />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

export default CourseKnowledgeAI;
