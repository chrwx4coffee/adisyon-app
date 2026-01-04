const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const checkPermission = require('../middleware/rbacMiddleware');
const { updateTable, getTableDetails } = require('../controllers/tableController');

router.get('/:id', authMiddleware, checkPermission('view:tables'), getTableDetails);
router.put('/:id', authMiddleware, checkPermission('manage:tables'), updateTable);

module.exports = router;
