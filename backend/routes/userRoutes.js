const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const checkPermission = require('../middleware/rbacMiddleware');
const { getUsers, createUser, deleteUser, updateUser } = require('../controllers/userController');

router.get('/', authMiddleware, checkPermission('manage:users'), getUsers);
router.post('/', authMiddleware, checkPermission('manage:users'), createUser);
router.put('/:id', authMiddleware, checkPermission('manage:users'), updateUser);
router.delete('/:id', authMiddleware, checkPermission('manage:users'), deleteUser);

module.exports = router;
