const permissions = {
    // Product permissions
    'create:product': ['admin', 'branch_manager', 'waiter'],
    'update:product': ['admin', 'branch_manager'], // Simplified for now, logic inside controller handles branch check
    'delete:product': ['admin', 'branch_manager'],
    'delete:product': ['admin', 'branch_manager'],
    'cancel:product': ['admin', 'branch_manager'], // REPLACES OLD LIST: Restricted to Managers for database operations

    'view:products': ['admin', 'cashier', 'waiter', 'branch_manager'],
    'create:order': ['admin', 'cashier', 'waiter', 'branch_manager'],
    'view:order': ['admin', 'cashier', 'waiter', 'kitchen', 'branch_manager'],

    // Discount & Payment
    'apply:discount': ['admin', 'cashier', 'branch_manager'],
    'process:payment': ['admin', 'cashier', 'branch_manager'],

    // Reports
    'view:reports': ['admin', 'cashier', 'branch_manager'],
    'view:z_report': ['admin', 'cashier', 'branch_manager'],
    'view:global_stats': ['admin'],

    // Branch
    'manage:branch': ['admin'],

    // Users
    'manage:users': ['admin', 'branch_manager'],

    // Tables
    'manage:tables': ['admin', 'cashier', 'waiter', 'branch_manager'],
    'view:tables': ['admin', 'kitchen', 'branch_manager', 'cashier', 'waiter'], // Everyone basically?
};

/**
 * Middleware to check if the user's role has the required permission.
 * @param {string} action - The action to check permission for.
 */
const checkPermission = (action) => {
    return (req, res, next) => {
        const userRole = req.user.role;

        if (!userRole) {
            return res.status(403).json({ message: "Rol bilgisi bulunamadı." });
        }

        const allowedRoles = permissions[action];

        if (allowedRoles && allowedRoles.includes(userRole)) {
            next();
        } else {
            res.status(403).json({ message: "Bu işlem için yetkiniz yok." });
        }
    };
};

module.exports = checkPermission;
