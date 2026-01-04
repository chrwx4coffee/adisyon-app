const pool = require('../db/db');
const fs = require('fs');
const path = require('path');

// Helper for logging
const logAction = async (client, productId, userId, branchId, actionType, details) => {
    await client.query(
        'INSERT INTO product_logs (product_id, user_id, branch_id, action_type, change_details) VALUES ($1, $2, $3, $4, $5)',
        [productId, userId, branchId, actionType, details]
    );
};

exports.getProducts = async (req, res) => {
    try {
        const branchId = req.user.branch_id;

        let queryText = `
            SELECT p.*, c.name as category_name 
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.branch_id = $1 AND p.is_deleted = FALSE`;

        // Filter inactive products for non-admin/manager roles
        if (req.user.role !== 'admin' && req.user.role !== 'branch_manager') {
            queryText += ` AND p.is_active = TRUE`;
        }

        queryText += ` ORDER BY p.id ASC`;

        const result = await pool.query(queryText, [branchId]);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ürünler alınamadı' });
    }
};

exports.addProduct = async (req, res) => {

    if (!req.user) {
        return res.status(401).json({ message: "Token geçersiz veya eksik" });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { name, price, category_id } = req.body;
        const branchId = req.user.branch_id;
        let image_url = null;

        if (req.file) {
            image_url = '/images/' + req.file.filename;
        }

        const result = await client.query(
            'INSERT INTO products (name, price, image_url, branch_id, category_id, is_active) VALUES ($1, $2, $3, $4, $5, true) RETURNING *',
            [name, price, image_url, branchId, category_id || null]
        );
        const newProduct = result.rows[0];

        // Log action
        await logAction(client, newProduct.id, req.user.id, branchId, 'CREATE', { name, price, image_url, category_id });

        await client.query('COMMIT');
        res.json(newProduct);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Ürün eklenemedi' });
    } finally {
        client.release();
    }
};

exports.updateProduct = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const { name, price, category_id } = req.body;
        const branchId = req.user.branch_id;
        let image_url = null;

        if (req.file) {
            image_url = '/images/' + req.file.filename;
        }

        const existingRes = await client.query('SELECT * FROM products WHERE id = $1 AND branch_id = $2 AND is_deleted = FALSE', [id, branchId]);
        if (!existingRes.rows[0]) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Ürün bulunamadı veya bu şubeye ait değil' });
        }
        const oldProduct = existingRes.rows[0];

        const result = await client.query(
            `UPDATE products SET name=$1, price=$2, category_id=$3, image_url=COALESCE($4, image_url) WHERE id=$5 RETURNING *`,
            [name, price, category_id || null, image_url, id]
        );
        const updatedProduct = result.rows[0];

        // Log action
        await logAction(client, id, req.user.id, branchId, 'UPDATE', {
            old: oldProduct,
            new: updatedProduct
        });

        await client.query('COMMIT');
        res.json(updatedProduct);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Ürün güncellenemedi' });
    } finally {
        client.release();
    }
};

exports.deleteProduct = async (req, res) => {
    const { id } = req.params;
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const branchId = req.user.branch_id;
        const productResult = await client.query('SELECT * FROM products WHERE id = $1 AND branch_id = $2', [id, branchId]);
        const product = productResult.rows[0];

        if (!product) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: "Ürün bulunamadı" });
        }

        // Log before delete (or after, but we need product details)
        await logAction(client, id, req.user.id, branchId, 'DELETE', { product });

        // Delete from DB
        // Soft delete: update is_deleted to true
        await client.query('UPDATE products SET is_active = false, is_deleted = true WHERE id = $1', [id]);

        await client.query('COMMIT');

        // We keep the image for historical data integrity since it's a soft delete.

        res.json({ message: "Ürün silindi (soft delete)" });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error("Ürün silinirken hata:", err);
        res.status(500).json({ message: "Ürün silinirken hata oluştu" });
    } finally {
        client.release();
    }
};

exports.toggleActive = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const branchId = req.user.branch_id;

        const existing = await client.query('SELECT is_active FROM products WHERE id = $1 AND branch_id = $2 AND is_deleted = FALSE', [id, branchId]);
        if (!existing.rows[0]) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Ürün bulunamadı' });
        }

        const newStatus = !existing.rows[0].is_active;
        await client.query('UPDATE products SET is_active=$1 WHERE id=$2', [newStatus, id]);

        await logAction(client, id, req.user.id, branchId, 'TOGGLE', { oldStatus: !newStatus, newStatus });

        await client.query('COMMIT');
        res.json({ is_active: newStatus });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Durum değiştirilemedi' });
    } finally {
        client.release();
    }
};
