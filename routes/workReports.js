const express = require('express');
const router = express.Router();

const {
  getAllReports,
  getReportById,
  submitReport,
  reviewReport,
  deleteReport,
} = require('../controllers/workReportController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { uploadMultiple, handleMulterError } = require('../middleware/upload');

router.use(protect);

router.route('/')
  .get(getAllReports)
  .post(
    checkRole('employee', 'admin'),
    uploadMultiple('attachments', 5),
    handleMulterError,
    submitReport
  );

router.route('/:id')
  .get(getReportById)
  .delete(checkRole('admin', 'employee'), deleteReport);

router.put('/:id/review', checkRole('admin'), reviewReport);

module.exports = router;
