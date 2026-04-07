const Ticket = require('../models/Ticket');
const Notification = require('../models/Notification');
const User = require('../models/User');

// @desc    Get all tickets
// @route   GET /api/tickets
// @access  Admin (all), Client (own), Employee (assigned)
const getAllTickets = async (req, res) => {
  try {
    const { status, priority, project, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (project) filter.project = project;

    if (req.user.role === 'client') {
      filter.raisedBy = req.user._id;
    } else if (req.user.role === 'employee') {
      filter.assignedTo = req.user._id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Ticket.countDocuments(filter);
    const tickets = await Ticket.find(filter)
      .populate('raisedBy', 'name email clientCompany')
      .populate('project', 'title')
      .populate('assignedTo', 'name email department')
      .select('-messages')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: tickets,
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

// @desc    Get ticket by ID (with messages)
// @route   GET /api/tickets/:id
// @access  Admin, Client (own), Employee (assigned)
const getTicketById = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('raisedBy', 'name email clientCompany avatar')
      .populate('project', 'title')
      .populate('assignedTo', 'name email department avatar')
      .populate('messages.sender', 'name email avatar role');

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    // Access control
    if (req.user.role === 'client' && ticket.raisedBy._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this ticket' });
    }
    if (
      req.user.role === 'employee' &&
      (!ticket.assignedTo || ticket.assignedTo._id.toString() !== req.user._id.toString())
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this ticket' });
    }

    res.json({ success: true, data: ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create ticket
// @route   POST /api/tickets
// @access  Client, Admin
const createTicket = async (req, res) => {
  try {
    const { title, description, project, priority } = req.body;

    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Title and description are required' });
    }

    const ticket = await Ticket.create({
      title,
      description,
      raisedBy: req.user._id,
      project,
      priority: priority || 'medium',
      status: 'open',
      messages: [],
    });

    // Notify admins
    const admins = await User.find({ role: 'admin', isActive: true });
    const notifications = admins.map((admin) => ({
      recipient: admin._id,
      sender: req.user._id,
      type: 'ticket_raised',
      message: `New support ticket raised: ${title}`,
      relatedId: ticket._id,
      relatedModel: 'Ticket',
    }));
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    const populated = await Ticket.findById(ticket._id)
      .populate('raisedBy', 'name email')
      .populate('project', 'title');

    res.status(201).json({ success: true, message: 'Ticket created successfully', data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update ticket (status, assignedTo)
// @route   PUT /api/tickets/:id
// @access  Admin
const updateTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    const { status, assignedTo, priority } = req.body;
    if (status !== undefined) ticket.status = status;
    if (assignedTo !== undefined) ticket.assignedTo = assignedTo;
    if (priority !== undefined) ticket.priority = priority;

    if (status === 'resolved' || status === 'closed') {
      ticket.resolvedAt = new Date();
    }

    await ticket.save();

    // Notify ticket creator
    if (status) {
      await Notification.create({
        recipient: ticket.raisedBy,
        sender: req.user._id,
        type: 'ticket_updated',
        message: `Your ticket "${ticket.title}" status updated to ${status}`,
        relatedId: ticket._id,
        relatedModel: 'Ticket',
      });
    }

    // Notify assigned employee if assigned
    if (assignedTo) {
      await Notification.create({
        recipient: assignedTo,
        sender: req.user._id,
        type: 'ticket_updated',
        message: `You have been assigned to ticket: ${ticket.title}`,
        relatedId: ticket._id,
        relatedModel: 'Ticket',
      });
    }

    const updated = await Ticket.findById(ticket._id)
      .populate('raisedBy', 'name email')
      .populate('project', 'title')
      .populate('assignedTo', 'name email department');

    res.json({ success: true, message: 'Ticket updated successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add message to ticket
// @route   POST /api/tickets/:id/messages
// @access  Admin, Client (own), Employee (assigned)
const addMessage = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    // Access control
    if (req.user.role === 'client' && ticket.raisedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (
      req.user.role === 'employee' &&
      (!ticket.assignedTo || ticket.assignedTo.toString() !== req.user._id.toString())
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (ticket.status === 'closed') {
      return res.status(400).json({ success: false, message: 'Cannot add message to a closed ticket' });
    }

    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }

    const attachments = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach((file) => {
        attachments.push({ name: file.originalname, url: `/uploads/${file.filename}`, type: file.mimetype });
      });
    }

    const message = {
      sender: req.user._id,
      content,
      attachments,
      createdAt: new Date(),
    };

    ticket.messages.push(message);
    if (ticket.status === 'open') {
      ticket.status = 'in_progress';
    }
    await ticket.save();

    // Notify the other party
    const recipientId =
      req.user._id.toString() === ticket.raisedBy.toString()
        ? ticket.assignedTo
        : ticket.raisedBy;

    if (recipientId) {
      await Notification.create({
        recipient: recipientId,
        sender: req.user._id,
        type: 'ticket_updated',
        message: `New message in ticket: ${ticket.title}`,
        relatedId: ticket._id,
        relatedModel: 'Ticket',
      });
    }

    res.status(201).json({ success: true, message: 'Message added successfully', data: message });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Close ticket
// @route   PUT /api/tickets/:id/close
// @access  Admin, Client (own)
const closeTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    if (req.user.role === 'client' && ticket.raisedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    ticket.status = 'closed';
    ticket.resolvedAt = new Date();
    await ticket.save();

    res.json({ success: true, message: 'Ticket closed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllTickets, getTicketById, createTicket, updateTicket, addMessage, closeTicket };
