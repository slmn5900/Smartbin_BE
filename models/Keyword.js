const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
  rank: { type: Number },
  date: { type: Date, default: Date.now },
  searchVolume: { type: Number, default: 0 },
});

const keywordSchema = new mongoose.Schema(
  {
    keyword: {
      type: String,
      required: [true, 'Keyword is required'],
      trim: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project is required'],
    },
    currentRank: {
      type: Number,
      default: 0,
    },
    previousRank: {
      type: Number,
      default: 0,
    },
    targetRank: {
      type: Number,
      default: 1,
    },
    searchVolume: {
      type: Number,
      default: 0,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'very_hard'],
      default: 'medium',
    },
    type: {
      type: String,
      enum: ['short_tail', 'long_tail'],
      default: 'short_tail',
    },
    status: {
      type: String,
      enum: ['tracking', 'improved', 'declined', 'stable'],
      default: 'tracking',
    },
    history: [historySchema],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Keyword', keywordSchema);
