
const express = require("express");

const router = express.Router();

const {
  saveCourseKnowledge,
  askCourseKnowledgeAI,
} = require("../controllers/courseKnowledge.controller");

const protect = require("../middleware/auth.middleware");
const authorizeRole = require("../middleware/role.middleware");

// ADMIN: Save and index course knowledge
router.put(
  "/:courseId",
  protect,
  authorizeRole("admin"),
  saveCourseKnowledge
);

// SALES / SUPPORT: Ask AI about course knowledge
router.post(
  "/ask",
  protect,
  authorizeRole("sales", "support"),
  askCourseKnowledgeAI
);

module.exports = router;
