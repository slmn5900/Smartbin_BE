const express = require('express');
const router = express.Router();

const {
  getAllTickets,
  getTicketById,
  createTicket,
  updateTicket,
  addMessage,
  closeTicket,
} = require('../controllers/ticketController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { uploadMultiple, handleMulterError } = require('../middleware/upload');

router.use(protect);

router.route('/')
  .get(getAllTickets)
  .post(checkRole('client', 'admin'), createTicket);

router.route('/:id')
  .get(getTicketById)
  .put(checkRole('admin'), updateTicket);

router.post(
  '/:id/messages',
  uploadMultiple('attachments', 3),
  handleMulterError,
  addMessage
);

router.put('/:id/close', checkRole('admin', 'client'), closeTicket);

module.exports = router;
