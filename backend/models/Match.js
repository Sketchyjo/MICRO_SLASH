const mongoose = require('mongoose');

const MatchSchema = new mongoose.Schema({
  matchId: {
    type: Number,
    required: true,
    unique: true,
    index: true
  },
  player1Address: {
    type: String,
    required: true,
    lowercase: true
  },
  player2Address: {
    type: String,
    lowercase: true,
    default: null
  },
  stakeAmount: {
    type: String, // Store as string to preserve precision
    required: true
  },
  status: {
    type: String,
    enum: ['Open', 'InProgress', 'Committed', 'Revealed', 'Resolved', 'Refunded'],
    default: 'Open'
  },
  seed: {
    type: String,
    required: true
  },
  // Commit-reveal data
  player1CommitHash: {
    type: String,
    default: null
  },
  player2CommitHash: {
    type: String,
    default: null
  },
  player1Score: {
    type: Number,
    default: null
  },
  player2Score: {
    type: Number,
    default: null
  },
  player1Salt: {
    type: String,
    default: null
  },
  player2Salt: {
    type: String,
    default: null
  },
  // Game-specific data
  gameSeeds: {
    reactionFlash: String,
    patternRush: String,
    stroopSwipe: String
  },
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  joinedAt: {
    type: Date,
    default: null
  },
  commitDeadline: {
    type: Date,
    default: null
  },
  revealDeadline: {
    type: Date,
    default: null
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  // Winner
  winner: {
    type: String,
    lowercase: true,
    default: null
  },
  // Transaction hashes
  createTxHash: String,
  joinTxHash: String,
  resolveTxHash: String
});

// Indexes for efficient queries
MatchSchema.index({ status: 1, createdAt: -1 });
MatchSchema.index({ player1Address: 1 });
MatchSchema.index({ player2Address: 1 });

module.exports = mongoose.model('Match', MatchSchema);
