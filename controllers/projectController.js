const { validationResult } = require('express-validator');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Notification = require('../models/Notification');

// @desc    Get all projects
// @route   GET /api/projects
// @access  Admin, Employee
const getAllProjects = async (req, res) => {
  try {
    const { status, client, tag, search, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (client) filter.client = client;
    if (tag) filter.tags = tag;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Employees see only projects they're assigned to
    if (req.user.role === 'employee') {
      filter.assignedTeam = req.user._id;
    }

    // Clients see only their projects
    if (req.user.role === 'client') {
      filter.client = req.user._id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Project.countDocuments(filter);
    const projects = await Project.find(filter)
      .populate('client', 'name email clientCompany')
      .populate('assignedTeam', 'name email department')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: projects,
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

// @desc    Get project by ID
// @route   GET /api/projects/:id
// @access  Admin, Employee (assigned), Client (owner)
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('client', 'name email phone clientCompany')
      .populate('assignedTeam', 'name email department avatar')
      .populate('createdBy', 'name email')
      .populate('documents.uploadedBy', 'name email');

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Access control
    if (req.user.role === 'client' && project.client._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this project' });
    }
    if (
      req.user.role === 'employee' &&
      !project.assignedTeam.some((m) => m._id.toString() === req.user._id.toString())
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this project' });
    }

    // Get task summary
    const taskSummary = await Task.aggregate([
      { $match: { project: project._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const tasks = { total: 0, pending: 0, in_progress: 0, completed: 0, cancelled: 0 };
    taskSummary.forEach((t) => {
      tasks[t._id] = t.count;
      tasks.total += t.count;
    });

    res.json({ success: true, data: { ...project.toObject(), taskSummary: tasks } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create project
// @route   POST /api/projects
// @access  Admin
const createProject = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const {
      title,
      description,
      client,
      assignedTeam,
      status,
      startDate,
      endDate,
      budget,
      currency,
      tags,
      seoMetrics,
      socialMetrics,
      adBudget,
    } = req.body;

    const project = await Project.create({
      title,
      description,
      client,
      assignedTeam: assignedTeam || [],
      status: status || 'active',
      startDate,
      endDate,
      budget: budget || 0,
      currency: currency || 'USD',
      tags: tags || [],
      seoMetrics,
      socialMetrics,
      adBudget,
      createdBy: req.user._id,
    });

    // Notify assigned team members
    if (assignedTeam && assignedTeam.length > 0) {
      const notifications = assignedTeam.map((memberId) => ({
        recipient: memberId,
        sender: req.user._id,
        type: 'project_updated',
        message: `You have been assigned to project: ${title}`,
        relatedId: project._id,
        relatedModel: 'Project',
      }));
      await Notification.insertMany(notifications);
    }

    const populated = await Project.findById(project._id)
      .populate('client', 'name email clientCompany')
      .populate('assignedTeam', 'name email department')
      .populate('createdBy', 'name email');

    res.status(201).json({ success: true, message: 'Project created successfully', data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Admin
const updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const allowedFields = [
      'title', 'description', 'client', 'assignedTeam', 'status',
      'startDate', 'endDate', 'budget', 'currency', 'tags',
      'seoMetrics', 'socialMetrics', 'adBudget',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        project[field] = req.body[field];
      }
    });

    await project.save();

    // Notify team if status changed
    if (req.body.status) {
      const notifications = project.assignedTeam.map((memberId) => ({
        recipient: memberId,
        sender: req.user._id,
        type: 'project_updated',
        message: `Project "${project.title}" status updated to ${req.body.status}`,
        relatedId: project._id,
        relatedModel: 'Project',
      }));
      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }
    }

    const updated = await Project.findById(project._id)
      .populate('client', 'name email clientCompany')
      .populate('assignedTeam', 'name email department')
      .populate('createdBy', 'name email');

    res.json({ success: true, message: 'Project updated successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Admin
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    await project.deleteOne();
    res.json({ success: true, message: 'Project deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add document to project
// @route   POST /api/projects/:id/documents
// @access  Admin, Employee (assigned)
const addDocument = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const doc = {
      name: req.body.name || req.file.originalname,
      url: `/uploads/${req.file.filename}`,
      type: req.file.mimetype,
      uploadedBy: req.user._id,
      uploadedAt: new Date(),
    };

    project.documents.push(doc);
    await project.save();

    res.status(201).json({ success: true, message: 'Document added successfully', data: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Remove document from project
// @route   DELETE /api/projects/:id/documents/:docId
// @access  Admin
const removeDocument = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const docIndex = project.documents.findIndex(
      (d) => d._id.toString() === req.params.docId
    );

    if (docIndex === -1) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    project.documents.splice(docIndex, 1);
    await project.save();

    res.json({ success: true, message: 'Document removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get project tasks
// @route   GET /api/projects/:id/tasks
// @access  Admin, Employee (assigned), Client (owner)
const getProjectTasks = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Access control
    if (req.user.role === 'client' && project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const { status, priority, category, page = 1, limit = 20 } = req.query;
    const filter = { project: req.params.id };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Task.countDocuments(filter);
    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email avatar')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: tasks,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addDocument,
  removeDocument,
  getProjectTasks,
};
