const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const {
  getAllTasks,
  getMyTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  addAttachment,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { uploadSingle, handleMulterError } = require('../middleware/upload');

const createTaskValidation = [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('project').notEmpty().withMessage('Project is required'),
];

router.use(protect);

router.get('/my-tasks', checkRole('employee', 'admin'), getMyTasks);

router.route('/')
  .get(getAllTasks)
  .post(checkRole('admin'), createTaskValidation, createTask);

router.route('/:id')
  .get(getTaskById)
  .put(checkRole('admin', 'employee'), updateTask)
  .delete(checkRole('admin'), deleteTask);

router.post(
  '/:id/attachments',
  checkRole('admin', 'employee'),
  uploadSingle('attachment'),
  handleMulterError,
  addAttachment
);

module.exports = router;
