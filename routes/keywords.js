const express = require('express');
const router = express.Router();

const { getAllKeywords, getKeywordById, createKeyword, updateKeyword, bulkCreateKeywords, deleteKeyword, getKeywordStats } = require('../controllers/keywordController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Keywords
 *   description: SEO keyword rank tracking
 */

/**
 * @swagger
 * /api/keywords/stats:
 *   get:
 *     summary: Get keyword statistics (improved, declined, avg rank change)
 *     tags: [Keywords]
 *     parameters:
 *       - in: query
 *         name: project
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Keyword statistics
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
 *                         totalKeywords: { type: number }
 *                         improvedCount: { type: number }
 *                         declinedCount: { type: number }
 *                         stableCount: { type: number }
 *                         avgRankChange: { type: number }
 *                     byStatus: { type: array, items: { type: object } }
 *                     byDifficulty: { type: array, items: { type: object } }
 *                     byType: { type: array, items: { type: object } }
 */
router.get('/stats', checkRole('admin', 'employee'), getKeywordStats);

/**
 * @swagger
 * /api/keywords/bulk:
 *   post:
 *     summary: Bulk create keywords for a project (Admin/Employee)
 *     tags: [Keywords]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [keywords, project]
 *             properties:
 *               project: { type: string }
 *               keywords:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [keyword]
 *                   properties:
 *                     keyword: { type: string, example: digital marketing }
 *                     currentRank: { type: number, example: 10 }
 *                     targetRank: { type: number, example: 1 }
 *                     searchVolume: { type: number, example: 1500 }
 *                     difficulty: { type: string, enum: [easy, medium, hard, very_hard] }
 *                     type: { type: string, enum: [short_tail, long_tail] }
 *     responses:
 *       201:
 *         description: Keywords created successfully
 *       400:
 *         description: Keywords array required
 */
router.post('/bulk', checkRole('admin', 'employee'), bulkCreateKeywords);

/**
 * @swagger
 * /api/keywords:
 *   get:
 *     summary: Get all keywords with optional filters
 *     tags: [Keywords]
 *     parameters:
 *       - in: query
 *         name: project
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [tracking, improved, declined, stable] }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [short_tail, long_tail] }
 *       - in: query
 *         name: difficulty
 *         schema: { type: string, enum: [easy, medium, hard, very_hard] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of keywords
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedResponse' }
 *   post:
 *     summary: Create a keyword (Admin/Employee)
 *     tags: [Keywords]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [keyword, project]
 *             properties:
 *               keyword: { type: string, example: seo agency chennai }
 *               project: { type: string }
 *               currentRank: { type: number, example: 15 }
 *               targetRank: { type: number, example: 1 }
 *               searchVolume: { type: number, example: 800 }
 *               difficulty: { type: string, enum: [easy, medium, hard, very_hard] }
 *               type: { type: string, enum: [short_tail, long_tail] }
 *     responses:
 *       201:
 *         description: Keyword created successfully
 */
router.route('/')
  .get(getAllKeywords)
  .post(checkRole('admin', 'employee'), createKeyword);

/**
 * @swagger
 * /api/keywords/{id}:
 *   get:
 *     summary: Get keyword by ID with rank history
 *     tags: [Keywords]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Keyword details with history
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/Keyword' }
 *       404:
 *         description: Keyword not found
 *   put:
 *     summary: Update keyword rank (auto-determines improved/declined/stable status)
 *     tags: [Keywords]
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
 *               currentRank: { type: number, example: 7 }
 *               targetRank: { type: number }
 *               searchVolume: { type: number }
 *               difficulty: { type: string, enum: [easy, medium, hard, very_hard] }
 *               type: { type: string, enum: [short_tail, long_tail] }
 *     responses:
 *       200:
 *         description: Keyword updated with new rank history entry
 *       404:
 *         description: Keyword not found
 *   delete:
 *     summary: Delete keyword (Admin only)
 *     tags: [Keywords]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Keyword deleted successfully
 */
router.route('/:id')
  .get(getKeywordById)
  .put(checkRole('admin', 'employee'), updateKeyword)
  .delete(checkRole('admin'), deleteKeyword);

module.exports = router;
