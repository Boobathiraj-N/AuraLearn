const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const authRoutes = require("./routes/auth.routes");
const errorHandler = require("./middleware/error.middleware");
const adminRoutes = require("./routes/admin.routes");
const progressRoutes = require("./routes/progress.routes");
const submissionRoutes = require("./routes/submission.routes");
const uploadRoutes = require("./routes/upload.routes");
const enrollmentRoutes = require("./routes/enrollment.routes");
const leadRoutes = require("./routes/lead.routes");
const leadNoteRoutes = require("./routes/leadNote.routes");
const paymentRoutes = require("./routes/payment.routes");
const courseRoutes = require("./routes/course.routes");
const courseFeedbackRoutes = require("./routes/courseFeedback.routes");
const groupRoutes = require("./routes/group.routes");
const notificationRoutes = require("./routes/notification.routes");
const courseKnowledgeRoutes = require("./routes/courseKnowledge.routes");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "200kb" }));
app.use(morgan("dev"));

app.use("/api/admin", adminRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/leads", leadNoteRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/course-feedback", courseFeedbackRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/course-knowledge", courseKnowledgeRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AuraLearn API is running",
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});




app.use(errorHandler);

module.exports = app;