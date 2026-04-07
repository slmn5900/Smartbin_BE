const express = require('express');
const router = express.Router();

const {
  getDashboardStats,
  getEmployeePerformance,
  getClientOverview,
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.use(protect, checkRole('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/employee-performance', getEmployeePerformance);
router.get('/client-overview', getClientOverview);

module.exports = router;
