const Campaign = require('../models/Campaign');

// @desc    Get all campaigns
// @route   GET /api/campaigns
// @access  Admin, Employee
const getAllCampaigns = async (req, res) => {
  try {
    const { platform, status, project, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (platform) filter.platform = platform;
    if (status) filter.status = status;
    if (project) filter.project = project;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Campaign.countDocuments(filter);
    const campaigns = await Campaign.find(filter)
      .populate('project', 'title client')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: campaigns,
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

// @desc    Get campaign by ID
// @route   GET /api/campaigns/:id
// @access  Admin, Employee
const getCampaignById = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id)
      .populate('project', 'title client')
      .populate('createdBy', 'name email');

    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found' });
    }

    res.json({ success: true, data: campaign });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create campaign
// @route   POST /api/campaigns
// @access  Admin
const createCampaign = async (req, res) => {
  try {
    const {
      name, project, platform, type, status, budget,
      startDate, endDate, targetAudience, adSets,
    } = req.body;

    if (!name || !project || !platform || !type) {
      return res.status(400).json({ success: false, message: 'Name, project, platform and type are required' });
    }

    const campaign = await Campaign.create({
      name,
      project,
      platform,
      type,
      status: status || 'draft',
      budget: budget || 0,
      startDate,
      endDate,
      targetAudience,
      adSets: adSets || [],
      createdBy: req.user._id,
    });

    const populated = await Campaign.findById(campaign._id)
      .populate('project', 'title')
      .populate('createdBy', 'name email');

    res.status(201).json({ success: true, message: 'Campaign created successfully', data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update campaign
// @route   PUT /api/campaigns/:id
// @access  Admin, Employee
const updateCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found' });
    }

    const allowedFields = [
      'name', 'platform', 'type', 'status', 'budget', 'spent',
      'impressions', 'clicks', 'conversions', 'startDate', 'endDate',
      'targetAudience', 'adSets',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        campaign[field] = req.body[field];
      }
    });

    await campaign.save();

    const updated = await Campaign.findById(campaign._id)
      .populate('project', 'title')
      .populate('createdBy', 'name email');

    res.json({ success: true, message: 'Campaign updated successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete campaign
// @route   DELETE /api/campaigns/:id
// @access  Admin
const deleteCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found' });
    }
    await campaign.deleteOne();
    res.json({ success: true, message: 'Campaign deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get campaign stats (aggregated)
// @route   GET /api/campaigns/stats
// @access  Admin, Employee
const getCampaignStats = async (req, res) => {
  try {
    const { project } = req.query;

    const matchStage = {};
    if (project) matchStage.project = require('mongoose').Types.ObjectId.createFromHexString(project);

    const [byPlatform, byStatus, totals] = await Promise.all([
      Campaign.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$platform',
            count: { $sum: 1 },
            totalBudget: { $sum: '$budget' },
            totalSpent: { $sum: '$spent' },
            totalImpressions: { $sum: '$impressions' },
            totalClicks: { $sum: '$clicks' },
            totalConversions: { $sum: '$conversions' },
          },
        },
        { $sort: { totalSpent: -1 } },
      ]),
      Campaign.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalBudget: { $sum: '$budget' },
            totalSpent: { $sum: '$spent' },
          },
        },
      ]),
      Campaign.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalCampaigns: { $sum: 1 },
            totalBudget: { $sum: '$budget' },
            totalSpent: { $sum: '$spent' },
            totalImpressions: { $sum: '$impressions' },
            totalClicks: { $sum: '$clicks' },
            totalConversions: { $sum: '$conversions' },
          },
        },
      ]),
    ]);

    const summary = totals[0] || {
      totalCampaigns: 0, totalBudget: 0, totalSpent: 0,
      totalImpressions: 0, totalClicks: 0, totalConversions: 0,
    };

    res.json({
      success: true,
      data: {
        summary,
        byPlatform,
        byStatus,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllCampaigns,
  getCampaignById,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getCampaignStats,
};
