const PerformanceReport = require('../models/PerformanceReport');
const Project = require('../models/Project');
const Keyword = require('../models/Keyword');
const Campaign = require('../models/Campaign');
const Task = require('../models/Task');

// @desc    Get all performance reports
// @route   GET /api/reports
// @access  Admin, Client (own)
const getAllReports = async (req, res) => {
  try {
    const { client, project, reportType, startDate, endDate, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (reportType) filter.reportType = reportType;
    if (project) filter.project = project;

    // Clients see only their reports
    if (req.user.role === 'client') {
      filter.client = req.user._id;
    } else if (client) {
      filter.client = client;
    }

    if (startDate || endDate) {
      filter['period.startDate'] = {};
      if (startDate) filter['period.startDate'].$gte = new Date(startDate);
      if (endDate) filter['period.startDate'].$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await PerformanceReport.countDocuments(filter);
    const reports = await PerformanceReport.find(filter)
      .populate('project', 'title tags')
      .populate('client', 'name email clientCompany')
      .populate('generatedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: reports,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get performance report by ID
// @route   GET /api/reports/:id
// @access  Admin, Client (own)
const getReportById = async (req, res) => {
  try {
    const report = await PerformanceReport.findById(req.params.id)
      .populate('project', 'title tags client assignedTeam')
      .populate('client', 'name email clientCompany')
      .populate('generatedBy', 'name email');

    if (!report) {
      return res.status(404).json({ success: false, message: 'Performance report not found' });
    }

    if (req.user.role === 'client' && report.client._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this report' });
    }

    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate performance report from project data
// @route   POST /api/reports/generate
// @access  Admin
const generateReport = async (req, res) => {
  try {
    const {
      project: projectId,
      reportType,
      periodStart,
      periodEnd,
      metrics,
      seoSummary,
      socialSummary,
      adsSummary,
      recommendations,
    } = req.body;

    if (!projectId || !periodStart || !periodEnd) {
      return res.status(400).json({ success: false, message: 'Project, periodStart and periodEnd are required' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    // Auto-calculate keyword stats if not provided
    let keywordsImproved = metrics?.keywordsImproved || 0;
    let keywordsDeclined = metrics?.keywordsDeclined || 0;

    if (!metrics?.keywordsImproved && !metrics?.keywordsDeclined) {
      const [improved, declined] = await Promise.all([
        Keyword.countDocuments({ project: projectId, status: 'improved' }),
        Keyword.countDocuments({ project: projectId, status: 'declined' }),
      ]);
      keywordsImproved = improved;
      keywordsDeclined = declined;
    }

    // Auto-calculate campaign stats if not provided
    let campaignMetrics = { paid: 0 };
    if (!metrics?.traffic?.paid) {
      const campaignAgg = await Campaign.aggregate([
        {
          $match: {
            project: require('mongoose').Types.ObjectId.createFromHexString(projectId),
            startDate: { $lte: endDate },
            $or: [{ endDate: { $gte: startDate } }, { endDate: null }],
          },
        },
        { $group: { _id: null, totalClicks: { $sum: '$clicks' }, totalConversions: { $sum: '$conversions' } } },
      ]);
      if (campaignAgg.length > 0) {
        campaignMetrics.paid = campaignAgg[0].totalClicks || 0;
      }
    }

    const report = await PerformanceReport.create({
      project: projectId,
      client: project.client,
      reportType: reportType || 'monthly',
      period: { startDate, endDate },
      metrics: {
        traffic: {
          organic: metrics?.traffic?.organic || 0,
          paid: metrics?.traffic?.paid || campaignMetrics.paid,
          social: metrics?.traffic?.social || 0,
          direct: metrics?.traffic?.direct || 0,
        },
        leads: metrics?.leads || 0,
        conversions: metrics?.conversions || 0,
        revenue: metrics?.revenue || 0,
        keywordsImproved,
        keywordsDeclined,
        socialFollowers: metrics?.socialFollowers || 0,
        socialEngagement: metrics?.socialEngagement || 0,
      },
      seoSummary: seoSummary || '',
      socialSummary: socialSummary || '',
      adsSummary: adsSummary || '',
      recommendations: recommendations || '',
      generatedBy: req.user._id,
    });

    const populated = await PerformanceReport.findById(report._id)
      .populate('project', 'title tags')
      .populate('client', 'name email clientCompany')
      .populate('generatedBy', 'name email');

    res.status(201).json({ success: true, message: 'Performance report generated successfully', data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get report stats (traffic graph, leads over time, conversions)
// @route   GET /api/reports/stats
// @access  Admin, Client
const getReportStats = async (req, res) => {
  try {
    const { client, project, year } = req.query;

    const matchStage = {};
    if (req.user.role === 'client') {
      matchStage.client = require('mongoose').Types.ObjectId.createFromHexString(req.user._id.toString());
    } else if (client) {
      matchStage.client = require('mongoose').Types.ObjectId.createFromHexString(client);
    }
    if (project) {
      matchStage.project = require('mongoose').Types.ObjectId.createFromHexString(project);
    }
    if (year) {
      const y = parseInt(year);
      matchStage['period.startDate'] = {
        $gte: new Date(`${y}-01-01`),
        $lte: new Date(`${y}-12-31`),
      };
    }

    const [trafficOverTime, leadsOverTime, conversionsOverTime, totals] = await Promise.all([
      PerformanceReport.aggregate([
        { $match: matchStage },
        { $sort: { 'period.startDate': 1 } },
        {
          $project: {
            period: 1,
            organic: '$metrics.traffic.organic',
            paid: '$metrics.traffic.paid',
            social: '$metrics.traffic.social',
            direct: '$metrics.traffic.direct',
          },
        },
      ]),
      PerformanceReport.aggregate([
        { $match: matchStage },
        { $sort: { 'period.startDate': 1 } },
        {
          $project: {
            period: 1,
            leads: '$metrics.leads',
          },
        },
      ]),
      PerformanceReport.aggregate([
        { $match: matchStage },
        { $sort: { 'period.startDate': 1 } },
        {
          $project: {
            period: 1,
            conversions: '$metrics.conversions',
          },
        },
      ]),
      PerformanceReport.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalReports: { $sum: 1 },
            totalOrganic: { $sum: '$metrics.traffic.organic' },
            totalPaid: { $sum: '$metrics.traffic.paid' },
            totalSocial: { $sum: '$metrics.traffic.social' },
            totalLeads: { $sum: '$metrics.leads' },
            totalConversions: { $sum: '$metrics.conversions' },
            totalRevenue: { $sum: '$metrics.revenue' },
          },
        },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        summary: totals[0] || {},
        trafficOverTime,
        leadsOverTime,
        conversionsOverTime,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete performance report
// @route   DELETE /api/reports/:id
// @access  Admin
const deleteReport = async (req, res) => {
  try {
    const report = await PerformanceReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Performance report not found' });
    }
    await report.deleteOne();
    res.json({ success: true, message: 'Performance report deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllReports, getReportById, generateReport, getReportStats, deleteReport };
