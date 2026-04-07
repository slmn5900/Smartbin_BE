const WorkReport = require('../models/WorkReport');
const Notification = require('../models/Notification');
const User = require('../models/User');

// @desc    Get all work reports
// @route   GET /api/work-reports
// @access  Admin (all), Employee (own)
const getAllReports = async (req, res) => {
  try {
    const { status, reportType, project, submittedBy, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (reportType) filter.reportType = reportType;
    if (project) filter.project = project;

    // Employees only see their own reports
    if (req.user.role === 'employee') {
      filter.submittedBy = req.user._id;
    } else if (submittedBy) {
      filter.submittedBy = submittedBy;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await WorkReport.countDocuments(filter);
    const reports = await WorkReport.find(filter)
      .populate('task', 'title category')
      .populate('project', 'title')
      .populate('submittedBy', 'name email avatar')
      .populate('reviewedBy', 'name email')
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

// @desc    Get work report by ID
// @route   GET /api/work-reports/:id
// @access  Admin, Employee (own)
const getReportById = async (req, res) => {
  try {
    const report = await WorkReport.findById(req.params.id)
      .populate('task', 'title category status')
      .populate('project', 'title client')
      .populate('submittedBy', 'name email avatar department')
      .populate('reviewedBy', 'name email');

    if (!report) {
      return res.status(404).json({ success: false, message: 'Work report not found' });
    }

    // Employees can only view their own reports
    if (
      req.user.role === 'employee' &&
      report.submittedBy._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this report' });
    }

    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Submit work report
// @route   POST /api/work-reports
// @access  Employee
const submitReport = async (req, res) => {
  try {
    const { title, description, task, project, reportType, workDate, timeSpent, links } = req.body;

    if (!title || !project) {
      return res.status(400).json({ success: false, message: 'Title and project are required' });
    }

    const attachments = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach((file) => {
        attachments.push({
          name: file.originalname,
          url: `/uploads/${file.filename}`,
          type: file.mimetype,
        });
      });
    }

    let parsedLinks = [];
    if (links) {
      try {
        parsedLinks = typeof links === 'string' ? JSON.parse(links) : links;
      } catch {
        parsedLinks = [];
      }
    }

    const report = await WorkReport.create({
      title,
      description,
      task,
      project,
      submittedBy: req.user._id,
      reportType: reportType || 'daily',
      status: 'pending',
      attachments,
      links: parsedLinks,
      workDate: workDate || new Date(),
      timeSpent: timeSpent || 0,
    });

    // Notify all admins
    const admins = await User.find({ role: 'admin', isActive: true });
    const notifications = admins.map((admin) => ({
      recipient: admin._id,
      sender: req.user._id,
      type: 'report_submitted',
      message: `${req.user.name} submitted a work report: ${title}`,
      relatedId: report._id,
      relatedModel: 'WorkReport',
    }));
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    const populated = await WorkReport.findById(report._id)
      .populate('task', 'title')
      .populate('project', 'title')
      .populate('submittedBy', 'name email avatar');

    res.status(201).json({ success: true, message: 'Work report submitted successfully', data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Review work report (approve/reject)
// @route   PUT /api/work-reports/:id/review
// @access  Admin
const reviewReport = async (req, res) => {
  try {
    const { status, reviewNote } = req.body;

    if (!status || !['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected' });
    }

    const report = await WorkReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Work report not found' });
    }

    if (report.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Report has already been reviewed' });
    }

    report.status = status;
    report.reviewedBy = req.user._id;
    report.reviewNote = reviewNote || '';
    await report.save();

    // Notify the employee
    await Notification.create({
      recipient: report.submittedBy,
      sender: req.user._id,
      type: status === 'approved' ? 'report_approved' : 'report_rejected',
      message: `Your work report "${report.title}" has been ${status}${reviewNote ? `: ${reviewNote}` : ''}`,
      relatedId: report._id,
      relatedModel: 'WorkReport',
    });

    const updated = await WorkReport.findById(report._id)
      .populate('task', 'title')
      .populate('project', 'title')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email');

    res.json({ success: true, message: `Report ${status} successfully`, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete work report
// @route   DELETE /api/work-reports/:id
// @access  Admin, Employee (own pending reports)
const deleteReport = async (req, res) => {
  try {
    const report = await WorkReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Work report not found' });
    }

    if (req.user.role === 'employee') {
      if (report.submittedBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized' });
      }
      if (report.status !== 'pending') {
        return res.status(400).json({ success: false, message: 'Cannot delete a reviewed report' });
      }
    }

    await report.deleteOne();
    res.json({ success: true, message: 'Work report deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllReports, getReportById, submitReport, reviewReport, deleteReport };
