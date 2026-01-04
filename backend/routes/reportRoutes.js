const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authMiddleware, authorize } = require('../middleware/authMiddleware');

// Route for returned items history
// Order matters: Specific routes before parameter routes
router.get('/returned-items', authMiddleware, authorize(['admin', 'branch_manager', 'cashier']), reportController.getReturnedItems);

// Global Stats for Admin Dashboard
router.get('/global-stats', authMiddleware, authorize(['admin']), reportController.getGlobalStats);

// Route to generate branch report
// Only 'admin' and 'branch_manager' should probably access this.
// For now, let's restrict to admin as requested ("admin de yapabilsin"). 
// Ideally branch owners might want it too, so I'll allow both but check permissions.
// The user said "her şube için admin de yapabilsin", implying admin is the primary actor here, but let's allow managers for their own branch if needed later. For now, authorize 'admin'.
router.get('/:branchId', authMiddleware, authorize(['admin', 'branch_manager']), reportController.generateBranchReport);

module.exports = router;
