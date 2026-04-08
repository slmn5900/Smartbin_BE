const express = require('express');
const router = express.Router();

const { getDashboardStats, getEmployeePerformance, getClientOverview } = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.use(protect, checkRole('admin'));

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin dashboard and analytics (Admin only)
 */

/**
 * @swagger
 * /api/admin/dashboard:
 *   get:
 *     summary: Get dashboard KPI statistics
 *     tags: [Admin]
 *     responses:
 *       200:
 *         description: Dashboard stats
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalClients: { type: number, example: 12 }
 *                     totalEmployees: { type: number, example: 8 }
 *                     activeProjects: { type: number, example: 5 }
 *                     pendingTasks: { type: number, example: 23 }
 *                     completedTasks: { type: number, example: 87 }
 *                     pendingReports: { type: number, example: 4 }
 *                     openTickets: { type: number, example: 3 }
 *                     totalRevenue: { type: number, example: 50000 }
 *       403:
 *         description: Admin access required
 */
router.get('/dashboard', getDashboardStats);

/**
 * @swagger
 * /api/admin/employee-performance:
 *   get:
 *     summary: Get performance stats for all employees
 *     tags: [Admin]
 *     responses:
 *       200:
 *         description: Employee performance data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       employee: { $ref: '#/components/schemas/User' }
 *                       tasks:
 *                         type: object
 *                         properties:
 *                           total: { type: number }
 *                           completed: { type: number }
 *                           inProgress: { type: number }
 *                           pending: { type: number }
 *                           completionRate: { type: number, example: 85 }
 *                       reports:
 *                         type: object
 *                         properties:
 *                           total: { type: number }
 *                           approved: { type: number }
 *       403:
 *         description: Admin access required
 */
router.get('/employee-performance', getEmployeePerformance);

/**
 * @swagger
 * /api/admin/client-overview:
 *   get:
 *     summary: Get project and task overview for all clients
 *     tags: [Admin]
 *     responses:
 *       200:
 *         description: Client overview data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       client: { $ref: '#/components/schemas/User' }
 *                       projects:
 *                         type: object
 *                         properties:
 *                           total: { type: number }
 *                           active: { type: number }
 *                           completed: { type: number }
 *                       tasks:
 *                         type: object
 *                         properties:
 *                           total: { type: number }
 *                           completed: { type: number }
 *                           completionRate: { type: number }
 *                       openTickets: { type: number }
 *                       totalBudget: { type: number }
 *       403:
 *         description: Admin access required
 */
router.get('/client-overview', getClientOverview);

module.exports = router;
