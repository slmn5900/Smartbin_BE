const express = require('express');
const router = express.Router();

const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { uploadSingle, handleMulterError } = require('../middleware/upload');

router.use(protect, checkRole('admin'));

router.route('/')
  .get(getAllUsers)
  .post(createUser);

router.route('/:id')
  .get(getUserById)
  .put(uploadSingle('avatar'), handleMulterError, updateUser)
  .delete(deleteUser);

module.exports = router;
