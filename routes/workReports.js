const express = require('express');
const router = express.Router();

const { getAllReports, getReportById, submitReport, reviewReport, deleteReport } = require('../controllers/workReportController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { uploadMultiple, handleMulterError } = require('../middleware/upload');

router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Work Reports
 *   description: Employee work report submission and review
 */

/**
 * @swagger
 * /api/work-reports:
 *   get:
 *     summary: Get work reports (Admin sees all, Employee sees own)
 *     tags: [Work Reports]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, approved, rejected] }
 *       - in: query
 *         name: reportType
 *         schema: { type: string, enum: [daily, weekly] }
 *       - in: query
 *         name: project
 *         schema: { type: string }
 *       - in: query
 *         name: submittedBy
 *         schema: { type: string }
 *         description: Employee ID (Admin only)
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of work reports
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedResponse' }
 *   post:
 *     summary: Submit a work report (Employee/Admin)
 *     tags: [Work Reports]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [title, project]
 *             properties:
 *               title: { type: string, example: Weekly SEO Report }
 *               description: { type: string }
 *               project: { type: string }
 *               task: { type: string }
 *               reportType: { type: string, enum: [daily, weekly] }
 *               workDate: { type: string, format: date }
 *               timeSpent: { type: number, example: 6 }
 *               links: { type: string, description: JSON array of {title, url} objects }
 *               attachments:
 *                 type: array
 *                 items: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Report submitted and admins notified
 *       400:
 *         description: Validation error
 */
router.route('/')
  .get(getAllReports)
  .post(checkRole('employee', 'admin'), uploadMultiple('attachments', 5), handleMulterError, submitReport);

/**
 * @swagger
 * /api/work-reports/{id}:
 *   get:
 *     summary: Get work report by ID
 *     tags: [Work Reports]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Work report details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/WorkReport' }
 *       404:
 *         description: Report not found
 *   delete:
 *     summary: Delete work report (Employee can delete own pending, Admin can delete any)
 *     tags: [Work Reports]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Report deleted successfully
 *       400:
 *         description: Cannot delete a reviewed report
 *       404:
 *         description: Report not found
 */
router.route('/:id')
  .get(getReportById)
  .delete(checkRole('admin', 'employee'), deleteReport);

/**
 * @swagger
 * /api/work-reports/{id}/review:
 *   put:
 *     summary: Approve or reject a work report (Admin only)
 *     tags: [Work Reports]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [approved, rejected] }
 *               reviewNote: { type: string, example: Good work, all tasks completed }
 *     responses:
 *       200:
 *         description: Report reviewed and employee notified
 *       400:
 *         description: Invalid status or report already reviewed
 *       404:
 *         description: Report not found
 */
router.put('/:id/review', checkRole('admin'), reviewReport);

module.exports = router;
