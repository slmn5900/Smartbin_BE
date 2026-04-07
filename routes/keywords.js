const express = require('express');
const router = express.Router();

const {
  getAllKeywords,
  getKeywordById,
  createKeyword,
  updateKeyword,
  bulkCreateKeywords,
  deleteKeyword,
  getKeywordStats,
} = require('../controllers/keywordController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.use(protect);

router.get('/stats', checkRole('admin', 'employee'), getKeywordStats);
router.post('/bulk', checkRole('admin', 'employee'), bulkCreateKeywords);

router.route('/')
  .get(getAllKeywords)
  .post(checkRole('admin', 'employee'), createKeyword);

router.route('/:id')
  .get(getKeywordById)
  .put(checkRole('admin', 'employee'), updateKeyword)
  .delete(checkRole('admin'), deleteKeyword);

module.exports = router;
