const express = require('express');
const router = express.Router();

const {
  getAllReports,
  getReportById,
  generateReport,
  getReportStats,
  deleteReport,
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.use(protect);

router.get('/stats', getReportStats);

router.route('/')
  .get(getAllReports)
  .post(checkRole('admin'), generateReport);

router.route('/:id')
  .get(getReportById)
  .delete(checkRole('admin'), deleteReport);

module.exports = router;
