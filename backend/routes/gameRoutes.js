const express = require('express');
const router = express.Router();
const Question = require('../models/Question');

// Get random question (for practice mode)
router.get('/practice-question', async (req, res) => {
  try {
    const count = await Question.countDocuments({ isActive: true });
    const random = Math.floor(Math.random() * count);
    const question = await Question.findOne({ isActive: true }).skip(random).select('-answers.score');
    res.json(question);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
