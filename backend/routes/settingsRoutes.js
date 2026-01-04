const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const { getSettings, updateSettings } = require('../controllers/settingsController');

// Multer Config (Reusing similar config to productRoutes)
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '..', 'public', 'images'));
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        cb(null, 'logo-' + Date.now() + ext);
    }
});

const upload = multer({ storage });

// Check Permission helper if needed, but for now we restrict to admin in the handler likely
// Actually, let's restrict routes here
const checkRole = (roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) {
        return res.status(403).json({ message: "Erişim reddedildi" });
    }
    next();
};

// GET settings (publicly accessible or authenticated? Assuming authenticated for now, but maybe public for login page?)
// Ideally anyone should see the logo/theme.
// Let's make GET public so login page can see it.
router.get('/', getSettings);

// PUT settings (Admin only)
router.put('/', authMiddleware, checkRole(['admin']), upload.single('logo'), updateSettings);

module.exports = router;
