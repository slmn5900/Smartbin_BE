const express = require('express');
const router = express.Router();

const { getAllTickets, getTicketById, createTicket, updateTicket, addMessage, closeTicket } = require('../controllers/ticketController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { uploadMultiple, handleMulterError } = require('../middleware/upload');

router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Tickets
 *   description: Support ticket system
 */

/**
 * @swagger
 * /api/tickets:
 *   get:
 *     summary: Get tickets (Admin sees all, Client sees own, Employee sees assigned)
 *     tags: [Tickets]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [open, in_progress, resolved, closed] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [low, medium, high, urgent] }
 *       - in: query
 *         name: project
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of tickets
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedResponse' }
 *   post:
 *     summary: Create a support ticket (Client/Admin)
 *     tags: [Tickets]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, description]
 *             properties:
 *               title: { type: string, example: Report download not working }
 *               description: { type: string, example: Cannot download the monthly report PDF }
 *               project: { type: string }
 *               priority: { type: string, enum: [low, medium, high, urgent] }
 *     responses:
 *       201:
 *         description: Ticket created and admins notified
 *       400:
 *         description: Validation error
 */
router.route('/')
  .get(getAllTickets)
  .post(checkRole('client', 'admin'), createTicket);

/**
 * @swagger
 * /api/tickets/{id}:
 *   get:
 *     summary: Get ticket by ID with full message thread
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Ticket with messages
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/Ticket' }
 *       404:
 *         description: Ticket not found
 *   put:
 *     summary: Update ticket status / assign to employee (Admin only)
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status: { type: string, enum: [open, in_progress, resolved, closed] }
 *               assignedTo: { type: string, description: Employee user ID }
 *               priority: { type: string, enum: [low, medium, high, urgent] }
 *     responses:
 *       200:
 *         description: Ticket updated and parties notified
 *       404:
 *         description: Ticket not found
 */
router.route('/:id')
  .get(getTicketById)
  .put(checkRole('admin'), updateTicket);

/**
 * @swagger
 * /api/tickets/{id}/messages:
 *   post:
 *     summary: Add a message to ticket thread (Admin/Client/Assigned Employee)
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content: { type: string, example: We are looking into this issue }
 *               attachments:
 *                 type: array
 *                 items: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Message added and other party notified
 *       400:
 *         description: Cannot add message to closed ticket
 *       404:
 *         description: Ticket not found
 */
router.post('/:id/messages', uploadMultiple('attachments', 3), handleMulterError, addMessage);

/**
 * @swagger
 * /api/tickets/{id}/close:
 *   put:
 *     summary: Close a ticket (Admin/Client who raised it)
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Ticket closed successfully
 *       403:
 *         description: Not authorized to close this ticket
 *       404:
 *         description: Ticket not found
 */
router.put('/:id/close', checkRole('admin', 'client'), closeTicket);

module.exports = router;
