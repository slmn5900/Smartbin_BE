const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const { getAllProjects, getProjectById, createProject, updateProject, deleteProject, addDocument, removeDocument, getProjectTasks } = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { uploadSingle, handleMulterError } = require('../middleware/upload');

const createProjectValidation = [
  body('title').trim().notEmpty().withMessage('Project title is required'),
  body('client').notEmpty().withMessage('Client is required'),
];

router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Projects
 *   description: Project management
 */

/**
 * @swagger
 * /api/projects:
 *   get:
 *     summary: Get all projects (filtered by role)
 *     tags: [Projects]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [active, completed, on_hold, cancelled] }
 *       - in: query
 *         name: client
 *         schema: { type: string }
 *         description: Client user ID
 *       - in: query
 *         name: tag
 *         schema: { type: string, enum: [seo, social_media, ppc, content] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of projects
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedResponse' }
 *   post:
 *     summary: Create a new project (Admin only)
 *     tags: [Projects]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, client]
 *             properties:
 *               title: { type: string, example: SEO Campaign Q1 }
 *               description: { type: string }
 *               client: { type: string, example: 64f1a2b3c4d5e6f7a8b9c0d1 }
 *               assignedTeam: { type: array, items: { type: string } }
 *               status: { type: string, enum: [active, completed, on_hold, cancelled] }
 *               startDate: { type: string, format: date }
 *               endDate: { type: string, format: date }
 *               budget: { type: number, example: 5000 }
 *               currency: { type: string, example: USD }
 *               tags: { type: array, items: { type: string, enum: [seo, social_media, ppc, content] } }
 *     responses:
 *       201:
 *         description: Project created successfully
 *       400:
 *         description: Validation error
 *       403:
 *         description: Admin access required
 */
router.route('/')
  .get(getAllProjects)
  .post(checkRole('admin'), createProjectValidation, createProject);

/**
 * @swagger
 * /api/projects/{id}:
 *   get:
 *     summary: Get project by ID with task summary
 *     tags: [Projects]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Project details with task summary
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/Project' }
 *       404:
 *         description: Project not found
 *   put:
 *     summary: Update project (Admin only)
 *     tags: [Projects]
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
 *               title: { type: string }
 *               status: { type: string, enum: [active, completed, on_hold, cancelled] }
 *               budget: { type: number }
 *               assignedTeam: { type: array, items: { type: string } }
 *     responses:
 *       200:
 *         description: Project updated successfully
 *       404:
 *         description: Project not found
 *   delete:
 *     summary: Delete project (Admin only)
 *     tags: [Projects]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Project deleted successfully
 *       404:
 *         description: Project not found
 */
router.route('/:id')
  .get(getProjectById)
  .put(checkRole('admin'), updateProject)
  .delete(checkRole('admin'), deleteProject);

/**
 * @swagger
 * /api/projects/{id}/tasks:
 *   get:
 *     summary: Get all tasks for a project
 *     tags: [Projects]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, in_progress, completed, cancelled] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [low, medium, high, urgent] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Project tasks
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedResponse' }
 */
router.get('/:id/tasks', getProjectTasks);

/**
 * @swagger
 * /api/projects/{id}/documents:
 *   post:
 *     summary: Upload a document to project (Admin/Employee)
 *     tags: [Projects]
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
 *             required: [document]
 *             properties:
 *               document:
 *                 type: string
 *                 format: binary
 *                 description: File (PDF, image, DOC, XLS — max 10MB)
 *               name:
 *                 type: string
 *                 description: Custom document name
 *     responses:
 *       201:
 *         description: Document uploaded successfully
 *       400:
 *         description: No file uploaded
 *       404:
 *         description: Project not found
 */
router.post('/:id/documents', checkRole('admin', 'employee'), uploadSingle('document'), handleMulterError, addDocument);

/**
 * @swagger
 * /api/projects/{id}/documents/{docId}:
 *   delete:
 *     summary: Remove a document from project (Admin only)
 *     tags: [Projects]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: docId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Document removed successfully
 *       404:
 *         description: Project or document not found
 */
router.delete('/:id/documents/:docId', checkRole('admin'), removeDocument);

module.exports = router;
