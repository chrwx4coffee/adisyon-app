const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const {
    getProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleActive
} = require('../controllers/productController');

// Multer config
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '..', 'public', 'images'));
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        cb(null, Date.now() + ext);
    }
});

const upload = multer({ storage });

const checkPermission = require('../middleware/rbacMiddleware');

// Routes
router.get('/', authMiddleware, checkPermission('view:products'), getProducts);
router.post('/', authMiddleware, checkPermission('create:product'), upload.single('image'), addProduct);
router.put('/:id', authMiddleware, checkPermission('update:product'), upload.single('image'), updateProduct);
router.delete('/:id', authMiddleware, checkPermission('delete:product'), deleteProduct);
router.patch('/:id/toggle', authMiddleware, checkPermission('update:product'), toggleActive);

module.exports = router;
