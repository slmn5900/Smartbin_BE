const express = require('express');
const router = express.Router();

const { getAllCampaigns, getCampaignById, createCampaign, updateCampaign, deleteCampaign, getCampaignStats } = require('../controllers/campaignController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.use(protect, checkRole('admin', 'employee'));

/**
 * @swagger
 * tags:
 *   name: Campaigns
 *   description: Ad campaign tracking (Google Ads, Meta Ads, Social)
 */

/**
 * @swagger
 * /api/campaigns/stats:
 *   get:
 *     summary: Get aggregated campaign statistics by platform and status
 *     tags: [Campaigns]
 *     parameters:
 *       - in: query
 *         name: project
 *         schema: { type: string }
 *         description: Filter stats by project ID
 *     responses:
 *       200:
 *         description: Campaign statistics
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
 *                         totalCampaigns: { type: number }
 *                         totalBudget: { type: number }
 *                         totalSpent: { type: number }
 *                         totalImpressions: { type: number }
 *                         totalClicks: { type: number }
 *                         totalConversions: { type: number }
 *                     byPlatform: { type: array, items: { type: object } }
 *                     byStatus: { type: array, items: { type: object } }
 */
router.get('/stats', getCampaignStats);

/**
 * @swagger
 * /api/campaigns:
 *   get:
 *     summary: Get all campaigns
 *     tags: [Campaigns]
 *     parameters:
 *       - in: query
 *         name: platform
 *         schema: { type: string, enum: [google_ads, meta_ads, instagram, twitter, linkedin, youtube] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [active, paused, completed, draft] }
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
 *         description: List of campaigns
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/PaginatedResponse' }
 *   post:
 *     summary: Create a new campaign (Admin only)
 *     tags: [Campaigns]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, project, platform, type]
 *             properties:
 *               name: { type: string, example: Google Search Q1 }
 *               project: { type: string }
 *               platform: { type: string, enum: [google_ads, meta_ads, instagram, twitter, linkedin, youtube] }
 *               type: { type: string, enum: [search, display, social, video, shopping] }
 *               status: { type: string, enum: [active, paused, completed, draft] }
 *               budget: { type: number, example: 2000 }
 *               startDate: { type: string, format: date }
 *               endDate: { type: string, format: date }
 *               targetAudience: { type: string }
 *     responses:
 *       201:
 *         description: Campaign created successfully
 *       400:
 *         description: Validation error
 */
router.route('/')
  .get(getAllCampaigns)
  .post(checkRole('admin'), createCampaign);

/**
 * @swagger
 * /api/campaigns/{id}:
 *   get:
 *     summary: Get campaign by ID
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Campaign details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/Campaign' }
 *       404:
 *         description: Campaign not found
 *   put:
 *     summary: Update campaign metrics and details (Admin/Employee)
 *     tags: [Campaigns]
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
 *               status: { type: string, enum: [active, paused, completed, draft] }
 *               spent: { type: number }
 *               impressions: { type: number }
 *               clicks: { type: number }
 *               conversions: { type: number }
 *     responses:
 *       200:
 *         description: Campaign updated successfully
 *       404:
 *         description: Campaign not found
 *   delete:
 *     summary: Delete campaign (Admin only)
 *     tags: [Campaigns]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Campaign deleted successfully
 *       404:
 *         description: Campaign not found
 */
router.route('/:id')
  .get(getCampaignById)
  .put(updateCampaign)
  .delete(checkRole('admin'), deleteCampaign);

module.exports = router;
