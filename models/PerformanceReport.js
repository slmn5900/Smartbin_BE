const mongoose = require('mongoose');

const performanceReportSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project is required'],
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Client is required'],
    },
    reportType: {
      type: String,
      enum: ['weekly', 'monthly'],
      default: 'monthly',
    },
    period: {
      startDate: { type: Date, required: true },
      endDate: { type: Date, required: true },
    },
    metrics: {
      traffic: {
        organic: { type: Number, default: 0 },
        paid: { type: Number, default: 0 },
        social: { type: Number, default: 0 },
        direct: { type: Number, default: 0 },
      },
      leads: { type: Number, default: 0 },
      conversions: { type: Number, default: 0 },
      revenue: { type: Number, default: 0 },
      keywordsImproved: { type: Number, default: 0 },
      keywordsDeclined: { type: Number, default: 0 },
      socialFollowers: { type: Number, default: 0 },
      socialEngagement: { type: Number, default: 0 },
    },
    seoSummary: {
      type: String,
    },
    socialSummary: {
      type: String,
    },
    adsSummary: {
      type: String,
    },
    recommendations: {
      type: String,
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('PerformanceReport', performanceReportSchema);
