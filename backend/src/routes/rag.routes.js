const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth.middleware");
const authorizeRole = require("../middleware/role.middleware");

const {
  ingestLesson,
  askMentor,
} = require("../controllers/rag.controller");

// Admin only: Ingest lesson notes
router.post(
  "/ingest",
  protect,
  authorizeRole("admin"),
  ingestLesson
);

// Student only: Ask AI Mentor
router.post(
  "/ask",
  protect,
  authorizeRole("student"),
  askMentor
);

module.exports = router;