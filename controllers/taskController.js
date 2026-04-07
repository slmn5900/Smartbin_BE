const { validationResult } = require('express-validator');
const Task = require('../models/Task');
const Notification = require('../models/Notification');

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Admin, Employee, Client
const getAllTasks = async (req, res) => {
  try {
    const { status, priority, category, assignedTo, project, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (project) filter.project = project;

    // Employees see only their assigned tasks
    if (req.user.role === 'employee') {
      filter.assignedTo = req.user._id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Task.countDocuments(filter);
    const tasks = await Task.find(filter)
      .populate('project', 'title status')
      .populate('assignedTo', 'name email avatar')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: tasks,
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

// @desc    Get my tasks (for logged-in employee)
// @route   GET /api/tasks/my-tasks
// @access  Employee
const getMyTasks = async (req, res) => {
  try {
    const { status, priority, category, page = 1, limit = 20 } = req.query;

    const filter = { assignedTo: req.user._id };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Task.countDocuments(filter);
    const tasks = await Task.find(filter)
      .populate('project', 'title status client')
      .populate('assignedBy', 'name email')
      .sort({ dueDate: 1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: tasks,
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

// @desc    Get task by ID
// @route   GET /api/tasks/:id
// @access  Admin, Employee (assigned), Client
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'title status client')
      .populate('assignedTo', 'name email avatar department')
      .populate('assignedBy', 'name email');

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Access control for employees
    if (
      req.user.role === 'employee' &&
      task.assignedTo &&
      task.assignedTo._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this task' });
    }

    res.json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create task
// @route   POST /api/tasks
// @access  Admin
const createTask = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const {
      title,
      description,
      project,
      assignedTo,
      status,
      priority,
      category,
      dueDate,
      estimatedHours,
      notes,
    } = req.body;

    const task = await Task.create({
      title,
      description,
      project,
      assignedTo,
      assignedBy: req.user._id,
      status: status || 'pending',
      priority: priority || 'medium',
      category: category || 'other',
      dueDate,
      estimatedHours: estimatedHours || 0,
      notes,
    });

    // Create notification for assignee
    if (assignedTo) {
      await Notification.create({
        recipient: assignedTo,
        sender: req.user._id,
        type: 'task_assigned',
        message: `You have been assigned a new task: ${title}`,
        relatedId: task._id,
        relatedModel: 'Task',
      });
    }

    const populated = await Task.findById(task._id)
      .populate('project', 'title status')
      .populate('assignedTo', 'name email avatar')
      .populate('assignedBy', 'name email');

    res.status(201).json({ success: true, message: 'Task created successfully', data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Admin, Employee (status update only)
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Employees can only update status and actualHours of their assigned tasks
    if (req.user.role === 'employee') {
      if (!task.assignedTo || task.assignedTo.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this task' });
      }
      const { status, actualHours, notes } = req.body;
      if (status !== undefined) task.status = status;
      if (actualHours !== undefined) task.actualHours = actualHours;
      if (notes !== undefined) task.notes = notes;
      if (status === 'completed') task.completedAt = new Date();
    } else {
      // Admin can update everything
      const allowedFields = [
        'title', 'description', 'project', 'assignedTo', 'status',
        'priority', 'category', 'dueDate', 'estimatedHours',
        'actualHours', 'notes',
      ];
      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          task[field] = req.body[field];
        }
      });

      if (req.body.status === 'completed') {
        task.completedAt = new Date();
      }

      // If assignedTo changed, notify new assignee
      if (req.body.assignedTo && req.body.assignedTo !== task.assignedTo?.toString()) {
        await Notification.create({
          recipient: req.body.assignedTo,
          sender: req.user._id,
          type: 'task_assigned',
          message: `You have been assigned a task: ${task.title}`,
          relatedId: task._id,
          relatedModel: 'Task',
        });
      }
    }

    await task.save();

    const updated = await Task.findById(task._id)
      .populate('project', 'title status')
      .populate('assignedTo', 'name email avatar')
      .populate('assignedBy', 'name email');

    res.json({ success: true, message: 'Task updated successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Admin
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    await task.deleteOne();
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add attachment to task
// @route   POST /api/tasks/:id/attachments
// @access  Admin, Employee (assigned)
const addAttachment = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (req.user.role === 'employee') {
      if (!task.assignedTo || task.assignedTo.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized' });
      }
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const attachment = {
      name: req.body.name || req.file.originalname,
      url: `/uploads/${req.file.filename}`,
      type: req.file.mimetype,
    };

    task.attachments.push(attachment);
    await task.save();

    res.status(201).json({ success: true, message: 'Attachment added successfully', data: attachment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllTasks, getMyTasks, getTaskById, createTask, updateTask, deleteTask, addAttachment };
