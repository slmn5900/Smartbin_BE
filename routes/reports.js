const express = require('express');
const router = express.Router();

const { getAllReports, getReportById, generateReport, getReportStats, deleteReport } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Performance Reports
 *   description: Monthly/weekly performance reports for clients
 */

/**
 * @swagger
 * /api/reports/stats:
 *   get:
 *     summary: Get report statistics — traffic, leads, conversions over time
 *     tags: [Performance Reports]
 *     parameters:
 *       - in: query
 *         name: client
 *         schema: { type: string }
 *         description: Filter by client ID (Admin only)
 *       - in: query
 *         name: project
 *         schema: { type: string }
 *       - in: query
 *         name: year
 *         schema: { type: integer, example: 2024 }
 *     responses:
 *       200:
 *         description: Report statistics for graphs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       type: object
 *                       properties:
 *                         totalReports: { type: number }
 *                         totalOrganic: { type: number }
 *                         totalPaid: { type: number }
 *                         totalLeads: { type: number }
 *                         totalConversions: { type: number }
 *                         totalRevenue: { type: number }
 *                     trafficOverTime: { type: array, items: { type: object } }
 *                     leadsOverTime: { type: array, items: { type: object } }
 *                     conversionsOverTime: { type: array, items: { type: object } }
 */
router.get('/stats', getReportStats);

/**
 * @swagger
 * /api/reports:
 *   get:
 *     summary: Get performance reports (Admin sees all, Client sees own)
 *     tags: [Performance Reports]
 *     parameters:
 *       - in: query
 *         name: client
 *         schema: { type: string }
 *       - in: query
 *         name: project
 *         schema: { type: string }
 *       - in: query
 *         name: reportType
 *         schema: { type: string, enum: [weekly, monthly] }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of performance reports
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedResponse' }
 *   post:
 *     summary: Generate a performance report for a project (Admin only)
 *     tags: [Performance Reports]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [project, periodStart, periodEnd]
 *             properties:
 *               project: { type: string }
 *               reportType: { type: string, enum: [weekly, monthly] }
 *               periodStart: { type: string, format: date, example: "2024-01-01" }
 *               periodEnd: { type: string, format: date, example: "2024-01-31" }
 *               metrics:
 *                 type: object
 *                 properties:
 *                   traffic:
 *                     type: object
 *                     properties:
 *                       organic: { type: number }
 *                       paid: { type: number }
 *                       social: { type: number }
 *                       direct: { type: number }
 *                   leads: { type: number }
 *                   conversions: { type: number }
 *                   revenue: { type: number }
 *                   socialFollowers: { type: number }
 *                   socialEngagement: { type: number }
 *               seoSummary: { type: string }
 *               socialSummary: { type: string }
 *               adsSummary: { type: string }
 *               recommendations: { type: string }
 *     responses:
 *       201:
 *         description: Performance report generated successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: Project not found
 */
router.route('/')
  .get(getAllReports)
  .post(checkRole('admin'), generateReport);

/**
 * @swagger
 * /api/reports/{id}:
 *   get:
 *     summary: Get performance report by ID
 *     tags: [Performance Reports]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Performance report details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/PerformanceReport' }
 *       403:
 *         description: Not authorized to view this report
 *       404:
 *         description: Report not found
 *   delete:
 *     summary: Delete performance report (Admin only)
 *     tags: [Performance Reports]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Report deleted successfully
 *       404:
 *         description: Report not found
 */
router.route('/:id')
  .get(getReportById)
  .delete(checkRole('admin'), deleteReport);

module.exports = router;
