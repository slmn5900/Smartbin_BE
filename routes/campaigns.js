const express = require('express');
const router = express.Router();

const {
  getAllCampaigns,
  getCampaignById,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getCampaignStats,
} = require('../controllers/campaignController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.use(protect, checkRole('admin', 'employee'));

router.get('/stats', getCampaignStats);

router.route('/')
  .get(getAllCampaigns)
  .post(checkRole('admin'), createCampaign);

router.route('/:id')
  .get(getCampaignById)
  .put(updateCampaign)
  .delete(checkRole('admin'), deleteCampaign);

module.exports = router;
