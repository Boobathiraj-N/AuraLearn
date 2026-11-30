
import { useEffect, useRef, useState } from "react";
import { askAIMentor } from "../../services/aiMentorService";
import { Bot, Send, User, Loader2, BookOpen } from "lucide-react";

const AIMentor = ({ courseId, lessonId, lessonTitle }) => {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    setMessages([]);
    setQuestion("");
  }, [lessonId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const handleSend = async () => {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || loading || !lessonId) return;

    setMessages((prev) => [
      ...prev,
      { role: "user", text: trimmedQuestion },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await askAIMentor({
        courseId,
        lessonId,
        question: trimmedQuestion,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: response.data.answer,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text:
            error.response?.data?.message ||
            "Something went wrong. Please try again.",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[430px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-white/10 p-4">
        <div className="rounded-xl bg-violet-500/15 p-2">
          <Bot className="text-violet-400" size={22} />
        </div>

        <div className="min-w-0">
          <h3 className="font-semibold text-white">AI Mentor</h3>
          <p className="truncate text-xs text-gray-400">
            {lessonTitle || "Lesson Assistant"}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <BookOpen size={32} className="mb-3 text-violet-400" />

            <p className="font-medium text-white">
              Ask your lesson doubts
            </p>

            <p className="mt-2 max-w-[240px] text-xs text-gray-400">
              I'm here to explain topics using your current lesson materials.
            </p>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex gap-2 ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {message.role === "assistant" && (
              <div className="h-fit rounded-lg bg-violet-500/15 p-2">
                <Bot size={16} className="text-violet-400" />
              </div>
            )}

            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm leading-6 ${
                message.role === "user"
                  ? "bg-violet-600 text-white"
                  : message.isError
                  ? "bg-red-500/10 text-red-300"
                  : "bg-[#1f2937] text-gray-200"
              }`}
            >
              {message.text}
            </div>

            {message.role === "user" && (
              <div className="h-fit rounded-lg bg-white/10 p-2">
                <User size={16} className="text-gray-300" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Loader2 size={16} className="animate-spin text-violet-400" />
            AI Mentor is thinking...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-white/10 p-3">
        {!lessonId ? (
          <p className="text-center text-xs text-gray-400">
            Select a lesson to ask questions.
          </p>
        ) : (
          <div className="flex items-end gap-2">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask your doubt..."
              rows={2}
              disabled={loading}
              className="min-w-0 flex-1 resize-none rounded-xl border border-white/10 bg-[#090d18] px-3 py-2 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500 disabled:opacity-50"
            />

            <button
              onClick={handleSend}
              disabled={!question.trim() || loading}
              className="rounded-xl bg-violet-600 p-3 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send question"
            >
              <Send size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIMentor;
