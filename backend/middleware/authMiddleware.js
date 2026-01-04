// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: "Token yok" });
    }

    jwt.verify(token, process.env.SECRET_KEY, (err, user) => {
        if (err) {
            return res.status(403).json({ message: "Token geçersiz" });
        }

        req.user = user;

        // Admin branch context switch
        const branchHeader = req.headers['x-branch-id'];
        if (req.user.role === 'admin' && branchHeader) {
            req.user.branch_id = parseInt(branchHeader);
        }

        next();
    });
};

const authorize = (roles = []) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Yetkisiz erişim' });
        }
        next();
    };
};

module.exports = {
    authMiddleware,
    authorize
};
