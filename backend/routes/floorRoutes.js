const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const checkPermission = require('../middleware/rbacMiddleware');
const { getFloors, createFloor, updateFloor, deleteFloor } = require('../controllers/floorController');

router.get('/', authMiddleware, checkPermission('view:tables'), getFloors);
router.post('/', authMiddleware, checkPermission('manage:tables'), createFloor);
router.put('/:id', authMiddleware, checkPermission('manage:tables'), updateFloor);
router.delete('/:id', authMiddleware, checkPermission('manage:tables'), deleteFloor);

module.exports = router;
