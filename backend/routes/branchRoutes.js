const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const checkPermission = require('../middleware/rbacMiddleware');
const { getBranches, createBranch, updateBranch, deleteBranch } = require('../controllers/branchController');

router.get('/', authMiddleware, checkPermission('manage:branch'), getBranches);
router.post('/', authMiddleware, checkPermission('manage:branch'), createBranch);
router.put('/:id', authMiddleware, checkPermission('manage:branch'), updateBranch);
router.delete('/:id', authMiddleware, checkPermission('manage:branch'), deleteBranch);

module.exports = router;
