const mongoose = require('mongoose');

const AnswerSchema = new mongoose.Schema({
  text: { type: String, required: true },
  score: { type: Number, required: true }, // Weighted score (e.g., 35 points)
  variations: [{ type: String }] // Acceptable variations (e.g., "money", "cash", "dollars")
});

const QuestionSchema = new mongoose.Schema({
  prompt: { type: String, required: true },
  category: { type: String, default: 'General' },
  answers: [AnswerSchema], // Top 5-8 answers
  difficulty: { type: Number, min: 1, max: 5, default: 1 },
  isActive: { type: Boolean, default: true }
});

module.exports = mongoose.model('Question', QuestionSchema);
