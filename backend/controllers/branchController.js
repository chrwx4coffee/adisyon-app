const pool = require('../db/db');
const bcrypt = require('bcrypt');

exports.getBranches = async (req, res) => {
    try {
        const query = `
            SELECT b.*, 
                   (SELECT username FROM users WHERE branch_id = b.id AND role = 'branch_manager' LIMIT 1) as manager_name,
                   (SELECT id FROM users WHERE branch_id = b.id AND role = 'branch_manager' LIMIT 1) as manager_id
            FROM branches b
            ORDER BY b.id ASC
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Şubeler alınamadı' });
    }
};

exports.createBranch = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { name, address, phone, newUsers, managerId } = req.body;

        const branchResult = await client.query(
            'INSERT INTO branches (name, address, phone) VALUES ($1, $2, $3) RETURNING *',
            [name, address, phone]
        );
        const branch = branchResult.rows[0];

        // Assign existing user as manager
        if (managerId) {
            await client.query(
                `UPDATE users 
                 SET branch_id = $1, role = 'branch_manager' 
                 WHERE id = $2`,
                [branch.id, managerId]
            );
        }

        // Keep existing logic for backward compatibility or if newUsers is still used elsewhere
        if (newUsers && Array.isArray(newUsers) && newUsers.length > 0) {
            for (const user of newUsers) {
                if (user.username && user.password && user.role) {
                    const salt = await bcrypt.genSalt(10);
                    const hash = await bcrypt.hash(user.password, salt);
                    await client.query(
                        'INSERT INTO users (username, password_hash, role, branch_id) VALUES ($1, $2, $3, $4)',
                        [user.username, hash, user.role, branch.id]
                    );
                }
            }
        }

        await client.query('COMMIT');
        res.json(branch);
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Şube oluşturulamadı' });
    } finally {
        client.release();
    }
};

exports.updateBranch = async (req, res) => {
    const { id } = req.params;
    const { name, address, phone, managerId } = req.body;

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Update basic info
        const result = await client.query(
            'UPDATE branches SET name = $1, address = $2, phone = $3 WHERE id = $4 RETURNING *',
            [name, address, phone, id]
        );

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Şube bulunamadı' });
        }

        const branch = result.rows[0];

        // Update manager
        if (managerId) {
            // Unassign previous manager(s) for this branch to avoid duplicates
            // We set them to 'cashier' role or similar to keep them valid in the system
            await client.query(
                `UPDATE users 
                 SET role = 'cashier'
                 WHERE branch_id = $1 AND role = 'branch_manager'`,
                [id]
            );

            // Assign new manager
            await client.query(
                `UPDATE users 
                 SET branch_id = $1, role = 'branch_manager' 
                 WHERE id = $2`,
                [id, managerId]
            );
        }

        await client.query('COMMIT');
        res.json(branch);
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Şube güncellenemedi' });
    } finally {
        client.release();
    }
};

exports.deleteBranch = async (req, res) => {
    const { id } = req.params;
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Unlink Users (Set branch_id to NULL, maybe reset role if manager)
        await client.query(
            `UPDATE users 
             SET branch_id = NULL, 
                 role = CASE WHEN role = 'branch_manager' THEN 'cashier'::user_role ELSE role END
             WHERE branch_id = $1`,
            [id]
        );

        // 2. Delete related data in correct order to avoid FK violations

        // Delete Product Logs (references products, users, branches)
        await client.query('DELETE FROM product_logs WHERE branch_id = $1', [id]);

        // Delete Order Items (references orders, products) - Get relevant orders first? 
        // Or simpler: Delete order_items where order_id in (select id from orders where branch_id = $1)
        await client.query(
            'DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE branch_id = $1)',
            [id]
        );

        // Delete Orders (references branches)
        await client.query('DELETE FROM orders WHERE branch_id = $1', [id]);

        // Delete Product Restrictions (references products)
        await client.query(
            'DELETE FROM product_restrictions WHERE product_id IN (SELECT id FROM products WHERE branch_id = $1)',
            [id]
        );

        // Delete Products (references branches)
        await client.query('DELETE FROM products WHERE branch_id = $1', [id]);

        // Delete Tables (references floors)
        await client.query(
            'DELETE FROM tables WHERE floor_id IN (SELECT id FROM floors WHERE branch_id = $1)',
            [id]
        );

        // Delete Floors (references branches)
        await client.query('DELETE FROM floors WHERE branch_id = $1', [id]);

        // 3. Finally Delete Branch
        await client.query('DELETE FROM branches WHERE id = $1', [id]);

        await client.query('COMMIT');
        res.json({ message: 'Şube ve ilgili tüm veriler silindi' });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Şube silinemedi: ' + err.message });
    } finally {
        client.release();
    }
};
