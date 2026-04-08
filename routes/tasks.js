const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const { getAllTasks, getMyTasks, getTaskById, createTask, updateTask, deleteTask, addAttachment } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { uploadSingle, handleMulterError } = require('../middleware/upload');

const createTaskValidation = [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('project').notEmpty().withMessage('Project is required'),
];

router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Tasks
 *   description: Task management
 */

/**
 * @swagger
 * /api/tasks/my-tasks:
 *   get:
 *     summary: Get tasks assigned to the logged-in employee
 *     tags: [Tasks]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, in_progress, completed, cancelled] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [low, medium, high, urgent] }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: My tasks list
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedResponse' }
 */
router.get('/my-tasks', checkRole('employee', 'admin'), getMyTasks);

/**
 * @swagger
 * /api/tasks:
 *   get:
 *     summary: Get all tasks (Admin sees all, Employee sees own)
 *     tags: [Tasks]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, in_progress, completed, cancelled] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [low, medium, high, urgent] }
 *       - in: query
 *         name: category
 *         schema: { type: string, enum: [seo_onpage, seo_offpage, seo_technical, social_media, google_ads, meta_ads, content, design, reporting, other] }
 *       - in: query
 *         name: assignedTo
 *         schema: { type: string }
 *         description: Filter by employee ID (Admin only)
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
 *         description: List of tasks
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedResponse' }
 *   post:
 *     summary: Create a new task (Admin only)
 *     tags: [Tasks]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, project]
 *             properties:
 *               title: { type: string, example: On-page SEO audit }
 *               description: { type: string }
 *               project: { type: string, example: 64f1a2b3c4d5e6f7a8b9c0d1 }
 *               assignedTo: { type: string, example: 64f1a2b3c4d5e6f7a8b9c0d2 }
 *               priority: { type: string, enum: [low, medium, high, urgent], example: high }
 *               category: { type: string, enum: [seo_onpage, seo_offpage, seo_technical, social_media, google_ads, meta_ads, content, design, reporting, other] }
 *               dueDate: { type: string, format: date }
 *               estimatedHours: { type: number, example: 4 }
 *     responses:
 *       201:
 *         description: Task created and assignee notified
 *       400:
 *         description: Validation error
 *       403:
 *         description: Admin access required
 */
router.route('/')
  .get(getAllTasks)
  .post(checkRole('admin'), createTaskValidation, createTask);

/**
 * @swagger
 * /api/tasks/{id}:
 *   get:
 *     summary: Get task by ID
 *     tags: [Tasks]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Task details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/Task' }
 *       404:
 *         description: Task not found
 *   put:
 *     summary: Update task (Admin full update / Employee status + hours only)
 *     tags: [Tasks]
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
 *               status: { type: string, enum: [pending, in_progress, completed, cancelled] }
 *               priority: { type: string, enum: [low, medium, high, urgent] }
 *               actualHours: { type: number }
 *               notes: { type: string }
 *     responses:
 *       200:
 *         description: Task updated successfully
 *       403:
 *         description: Not authorized to update this task
 *       404:
 *         description: Task not found
 *   delete:
 *     summary: Delete task (Admin only)
 *     tags: [Tasks]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Task deleted successfully
 *       404:
 *         description: Task not found
 */
router.route('/:id')
  .get(getTaskById)
  .put(checkRole('admin', 'employee'), updateTask)
  .delete(checkRole('admin'), deleteTask);

/**
 * @swagger
 * /api/tasks/{id}/attachments:
 *   post:
 *     summary: Upload attachment to task (Admin/Employee)
 *     tags: [Tasks]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [attachment]
 *             properties:
 *               attachment:
 *                 type: string
 *                 format: binary
 *               name: { type: string }
 *     responses:
 *       201:
 *         description: Attachment added successfully
 *       400:
 *         description: No file uploaded
 *       404:
 *         description: Task not found
 */
router.post('/:id/attachments', checkRole('admin', 'employee'), uploadSingle('attachment'), handleMulterError, addAttachment);

module.exports = router;
