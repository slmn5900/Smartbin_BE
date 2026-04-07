const mongoose = require('mongoose');

const adSetSchema = new mongoose.Schema({
  name: { type: String, required: true },
  budget: { type: Number, default: 0 },
  impressions: { type: Number, default: 0 },
  clicks: { type: Number, default: 0 },
  conversions: { type: Number, default: 0 },
});

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Campaign name is required'],
      trim: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project is required'],
    },
    platform: {
      type: String,
      enum: ['google_ads', 'meta_ads', 'instagram', 'twitter', 'linkedin', 'youtube'],
      required: [true, 'Platform is required'],
    },
    type: {
      type: String,
      enum: ['search', 'display', 'social', 'video', 'shopping'],
      required: [true, 'Campaign type is required'],
    },
    status: {
      type: String,
      enum: ['active', 'paused', 'completed', 'draft'],
      default: 'draft',
    },
    budget: {
      type: Number,
      default: 0,
    },
    spent: {
      type: Number,
      default: 0,
    },
    impressions: {
      type: Number,
      default: 0,
    },
    clicks: {
      type: Number,
      default: 0,
    },
    conversions: {
      type: Number,
      default: 0,
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
    targetAudience: {
      type: String,
    },
    adSets: [adSetSchema],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

campaignSchema.virtual('ctr').get(function () {
  if (this.impressions === 0) return 0;
  return parseFloat(((this.clicks / this.impressions) * 100).toFixed(2));
});

campaignSchema.virtual('cpc').get(function () {
  if (this.clicks === 0) return 0;
  return parseFloat((this.spent / this.clicks).toFixed(2));
});

module.exports = mongoose.model('Campaign', campaignSchema);
