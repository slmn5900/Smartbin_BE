const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addDocument,
  removeDocument,
  getProjectTasks,
} = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { uploadSingle, handleMulterError } = require('../middleware/upload');

const createProjectValidation = [
  body('title').trim().notEmpty().withMessage('Project title is required'),
  body('client').notEmpty().withMessage('Client is required'),
];

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getAllProjects)
  .post(checkRole('admin'), createProjectValidation, createProject);

router.route('/:id')
  .get(getProjectById)
  .put(checkRole('admin'), updateProject)
  .delete(checkRole('admin'), deleteProject);

router.get('/:id/tasks', getProjectTasks);

router.post(
  '/:id/documents',
  checkRole('admin', 'employee'),
  uploadSingle('document'),
  handleMulterError,
  addDocument
);

router.delete('/:id/documents/:docId', checkRole('admin'), removeDocument);

module.exports = router;
