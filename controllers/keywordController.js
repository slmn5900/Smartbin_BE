const Keyword = require('../models/Keyword');

// @desc    Get all keywords
// @route   GET /api/keywords
// @access  Admin, Employee, Client
const getAllKeywords = async (req, res) => {
  try {
    const { project, status, type, difficulty, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (project) filter.project = project;
    if (status) filter.status = status;
    if (type) filter.type = type;
    if (difficulty) filter.difficulty = difficulty;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Keyword.countDocuments(filter);
    const keywords = await Keyword.find(filter)
      .populate('project', 'title client')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: keywords,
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

// @desc    Get keyword by ID
// @route   GET /api/keywords/:id
// @access  Admin, Employee
const getKeywordById = async (req, res) => {
  try {
    const keyword = await Keyword.findById(req.params.id)
      .populate('project', 'title')
      .populate('createdBy', 'name email');

    if (!keyword) {
      return res.status(404).json({ success: false, message: 'Keyword not found' });
    }

    res.json({ success: true, data: keyword });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create keyword
// @route   POST /api/keywords
// @access  Admin, Employee
const createKeyword = async (req, res) => {
  try {
    const { keyword, project, currentRank, targetRank, searchVolume, difficulty, type } = req.body;

    if (!keyword || !project) {
      return res.status(400).json({ success: false, message: 'Keyword and project are required' });
    }

    const kw = await Keyword.create({
      keyword,
      project,
      currentRank: currentRank || 0,
      previousRank: currentRank || 0,
      targetRank: targetRank || 1,
      searchVolume: searchVolume || 0,
      difficulty: difficulty || 'medium',
      type: type || 'short_tail',
      status: 'tracking',
      history: currentRank ? [{ rank: currentRank, searchVolume: searchVolume || 0 }] : [],
      createdBy: req.user._id,
    });

    const populated = await Keyword.findById(kw._id)
      .populate('project', 'title')
      .populate('createdBy', 'name email');

    res.status(201).json({ success: true, message: 'Keyword created successfully', data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update keyword (update rank, add history entry)
// @route   PUT /api/keywords/:id
// @access  Admin, Employee
const updateKeyword = async (req, res) => {
  try {
    const keyword = await Keyword.findById(req.params.id);
    if (!keyword) {
      return res.status(404).json({ success: false, message: 'Keyword not found' });
    }

    const { currentRank, targetRank, searchVolume, difficulty, type, status } = req.body;

    // If rank is updated, save previous rank and add history entry
    if (currentRank !== undefined && currentRank !== keyword.currentRank) {
      keyword.previousRank = keyword.currentRank;
      keyword.currentRank = currentRank;

      // Auto-determine status based on rank change
      if (currentRank < keyword.previousRank) {
        keyword.status = 'improved';
      } else if (currentRank > keyword.previousRank) {
        keyword.status = 'declined';
      } else {
        keyword.status = 'stable';
      }

      keyword.history.push({
        rank: currentRank,
        date: new Date(),
        searchVolume: searchVolume || keyword.searchVolume,
      });
    }

    if (targetRank !== undefined) keyword.targetRank = targetRank;
    if (searchVolume !== undefined) keyword.searchVolume = searchVolume;
    if (difficulty !== undefined) keyword.difficulty = difficulty;
    if (type !== undefined) keyword.type = type;
    if (status !== undefined) keyword.status = status;

    await keyword.save();

    const updated = await Keyword.findById(keyword._id)
      .populate('project', 'title')
      .populate('createdBy', 'name email');

    res.json({ success: true, message: 'Keyword updated successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Bulk create keywords
// @route   POST /api/keywords/bulk
// @access  Admin, Employee
const bulkCreateKeywords = async (req, res) => {
  try {
    const { keywords, project } = req.body;

    if (!keywords || !Array.isArray(keywords) || keywords.length === 0) {
      return res.status(400).json({ success: false, message: 'Keywords array is required' });
    }

    if (!project) {
      return res.status(400).json({ success: false, message: 'Project is required' });
    }

    const keywordsToCreate = keywords.map((kw) => ({
      keyword: kw.keyword,
      project,
      currentRank: kw.currentRank || 0,
      previousRank: kw.currentRank || 0,
      targetRank: kw.targetRank || 1,
      searchVolume: kw.searchVolume || 0,
      difficulty: kw.difficulty || 'medium',
      type: kw.type || 'short_tail',
      status: 'tracking',
      history: kw.currentRank ? [{ rank: kw.currentRank, searchVolume: kw.searchVolume || 0 }] : [],
      createdBy: req.user._id,
    }));

    const created = await Keyword.insertMany(keywordsToCreate);

    res.status(201).json({
      success: true,
      message: `${created.length} keywords created successfully`,
      data: created,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete keyword
// @route   DELETE /api/keywords/:id
// @access  Admin
const deleteKeyword = async (req, res) => {
  try {
    const keyword = await Keyword.findById(req.params.id);
    if (!keyword) {
      return res.status(404).json({ success: false, message: 'Keyword not found' });
    }
    await keyword.deleteOne();
    res.json({ success: true, message: 'Keyword deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get keyword stats
// @route   GET /api/keywords/stats
// @access  Admin, Employee
const getKeywordStats = async (req, res) => {
  try {
    const { project } = req.query;

    const matchStage = {};
    if (project) matchStage.project = require('mongoose').Types.ObjectId.createFromHexString(project);

    const [statusStats, difficultyStats, typeStats, rankStats] = await Promise.all([
      Keyword.aggregate([
        { $match: matchStage },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Keyword.aggregate([
        { $match: matchStage },
        { $group: { _id: '$difficulty', count: { $sum: 1 } } },
      ]),
      Keyword.aggregate([
        { $match: matchStage },
        { $group: { _id: '$type', count: { $sum: 1 } } },
      ]),
      Keyword.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalKeywords: { $sum: 1 },
            avgCurrentRank: { $avg: '$currentRank' },
            avgPreviousRank: { $avg: '$previousRank' },
            improvedCount: { $sum: { $cond: [{ $eq: ['$status', 'improved'] }, 1, 0] } },
            declinedCount: { $sum: { $cond: [{ $eq: ['$status', 'declined'] }, 1, 0] } },
            stableCount: { $sum: { $cond: [{ $eq: ['$status', 'stable'] }, 1, 0] } },
            trackingCount: { $sum: { $cond: [{ $eq: ['$status', 'tracking'] }, 1, 0] } },
          },
        },
        {
          $addFields: {
            avgRankChange: { $subtract: ['$avgPreviousRank', '$avgCurrentRank'] },
          },
        },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        summary: rankStats[0] || {},
        byStatus: statusStats,
        byDifficulty: difficultyStats,
        byType: typeStats,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllKeywords,
  getKeywordById,
  createKeyword,
  updateKeyword,
  bulkCreateKeywords,
  deleteKeyword,
  getKeywordStats,
};
