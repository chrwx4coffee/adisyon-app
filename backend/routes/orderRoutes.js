const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const checkPermission = require('../middleware/rbacMiddleware');
const orderController = require('../controllers/orderController');

// Routes
router.get('/', authMiddleware, checkPermission('view:order'), orderController.getOrders);
router.post('/', authMiddleware, checkPermission('create:order'), orderController.createOrder);
router.get('/:orderId', authMiddleware, checkPermission('view:order'), orderController.getOrder);

router.post('/:orderId/items', authMiddleware, checkPermission('create:order'), orderController.addItem);
router.put('/:orderId/items/:itemId', authMiddleware, checkPermission('create:order'), orderController.updateItem);
router.delete('/:orderId/items/:itemId', authMiddleware, checkPermission('cancel:product'), orderController.removeItem);
router.post('/:orderId/items/:itemId/return', authMiddleware, checkPermission('cancel:product'), orderController.returnOrderItem);

// Kitchen Routes
router.get('/kitchen/all', authMiddleware, orderController.getKitchenOrders); // Kitchen role check ideally
router.put('/:orderId/items/:itemId/ready', authMiddleware, orderController.markItemReady);

router.post('/:orderId/close', authMiddleware, checkPermission('process:payment'), orderController.closeOrder);

module.exports = router;
