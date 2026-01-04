const pool = require('../db/db');

// Helper to calculate order total
// Modified to ignore RETURNED items
const updateOrderTotal = async (client, orderId) => {
    const res = await client.query(
        "SELECT SUM(price * quantity) as total FROM order_items WHERE order_id = $1 AND status = 'ACTIVE'",
        [orderId]
    );
    const total = res.rows[0].total || 0;
    await client.query('UPDATE orders SET total_amount = $1 WHERE id = $2', [total, orderId]);
    return total;
};

exports.getOrders = async (req, res) => {
    // ... default implementation ...
    try {
        const branchId = req.user.branch_id;
        const { status } = req.query;

        let query = 'SELECT * FROM orders WHERE branch_id = $1';
        let params = [branchId];

        if (status) {
            query += ' AND status = $2';
            params.push(status);
        }

        query += ' ORDER BY created_at DESC';

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Siparişler alınamadı' });
    }
};

exports.createOrder = async (req, res) => {
    // ... implementation ...
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { table_no } = req.body;
        const branchId = req.user.branch_id;

        const check = await client.query(
            "SELECT * FROM orders WHERE table_no = $1 AND branch_id = $2 AND status = 'OPEN'",
            [table_no, branchId]
        );

        if (check.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ message: 'Bu masa zaten açık.', order: check.rows[0] });
        }

        const result = await client.query(
            "INSERT INTO orders (branch_id, table_no, status, total_amount) VALUES ($1, $2, 'OPEN', 0.00) RETURNING *",
            [branchId, table_no]
        );
        const order = result.rows[0];

        await client.query('COMMIT');
        res.json(order);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Adisyon açılamadı' });
    } finally {
        client.release();
    }
};

exports.getOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const branchId = req.user.branch_id;

        const orderRes = await pool.query('SELECT * FROM orders WHERE id = $1 AND branch_id = $2', [orderId, branchId]);
        if (orderRes.rows.length === 0) return res.status(404).json({ message: 'Adisyon bulunamadı' });

        const itemsRes = await pool.query('SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC', [orderId]);

        res.json({
            ...orderRes.rows[0],
            items: itemsRes.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Hata oluştu' });
    }
};

exports.addItem = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { orderId } = req.params;
        const { productId, quantity } = req.body;
        const branchId = req.user.branch_id;

        const orderCheck = await client.query("SELECT * FROM orders WHERE id = $1 AND branch_id = $2 AND status = 'OPEN'", [orderId, branchId]);
        if (orderCheck.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Açık adisyon bulunamadı' });
        }

        const prodRes = await client.query('SELECT price FROM products WHERE id = $1', [productId]);
        if (prodRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Ürün bulunamadı' });
        }
        const price = prodRes.rows[0].price;

        // Check if ACTIVE item exists to merge
        const itemCheck = await client.query("SELECT * FROM order_items WHERE order_id = $1 AND product_id = $2 AND status = 'ACTIVE'", [orderId, productId]);

        if (itemCheck.rows.length > 0) {
            const newQty = itemCheck.rows[0].quantity + (parseInt(quantity) || 1);
            await client.query('UPDATE order_items SET quantity = $1 WHERE id = $2', [newQty, itemCheck.rows[0].id]);
        } else {
            // New item is ACTIVE by default
            await client.query("INSERT INTO order_items (order_id, product_id, quantity, price, status) VALUES ($1, $2, $3, $4, 'ACTIVE')",
                [orderId, productId, parseInt(quantity) || 1, price]);
        }

        const newTotal = await updateOrderTotal(client, orderId);

        await client.query('COMMIT');
        res.json({ message: 'Ürün eklendi', total: newTotal });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Ürün eklenemedi' });
    } finally {
        client.release();
    }
};

exports.removeItem = async (req, res) => {
    // "Ürün İadesi" (Return) - Soft Delete (Used by Cashier Dashboard for OPEN orders)
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { orderId, itemId } = req.params;
        const branchId = req.user.branch_id;
        const userId = req.user.id; // Log who did it

        const orderCheck = await client.query(
            "SELECT * FROM orders WHERE id = $1 AND branch_id = $2 AND status = 'OPEN'",
            [orderId, branchId]
        );

        if (orderCheck.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Açık adisyon bulunamadı' });
        }

        // Soft delete: Mark as RETURNED
        await client.query(
            "UPDATE order_items SET status = 'RETURNED', returned_at = NOW(), returned_by = $3 WHERE id = $1 AND order_id = $2",
            [itemId, orderId, userId]
        );

        const newTotal = await updateOrderTotal(client, orderId);

        await client.query('COMMIT');
        res.json({ message: 'Ürün iade edildi', total: newTotal });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'İade işlemi başarısız' });
    } finally {
        client.release();
    }
};


exports.updateItem = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { orderId, itemId } = req.params;
        const { quantity } = req.body;
        const branchId = req.user.branch_id;

        const orderCheck = await client.query("SELECT * FROM orders WHERE id = $1 AND branch_id = $2 AND status = 'OPEN'", [orderId, branchId]);
        if (orderCheck.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Açık adisyon bulunamadı' });
        }

        if (quantity <= 0) {
            // Remove if 0
            await client.query('DELETE FROM order_items WHERE id = $1 AND order_id = $2', [itemId, orderId]);
        } else {
            await client.query('UPDATE order_items SET quantity = $1 WHERE id = $2 AND order_id = $3', [quantity, itemId, orderId]);
        }

        const newTotal = await updateOrderTotal(client, orderId);

        await client.query('COMMIT');
        res.json({ message: 'Ürün güncellendi', total: newTotal });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Güncelleme başarısız' });
    } finally {
        client.release();
    }
};

exports.closeOrder = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { orderId } = req.params;
        const branchId = req.user.branch_id;

        const orderRes = await client.query(
            "SELECT * FROM orders WHERE id = $1 AND branch_id = $2 AND status = 'OPEN'",
            [orderId, branchId]
        );

        if (orderRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Açık adisyon bulunamadı' });
        }

        await client.query(
            "UPDATE orders SET status = 'COMPLETED' WHERE id = $1",
            [orderId]
        );

        await client.query('COMMIT');
        res.json({ message: 'Adisyon kapatıldı' });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Adisyon kapatılamadı' });
    } finally {
        client.release();
    }
};

exports.returnOrderItem = async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { orderId, itemId } = req.params;
        const { returnQuantity } = req.body;
        const branchId = req.user.branch_id;
        const userId = req.user.id;

        // Allow returning from OPEN or COMPLETED orders
        const orderCheck = await client.query(
            "SELECT * FROM orders WHERE id = $1 AND branch_id = $2",
            [orderId, branchId]
        );

        if (orderCheck.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Sipariş bulunamadı' });
        }

        // Get the item
        const itemRes = await client.query(
            "SELECT * FROM order_items WHERE id = $1 AND order_id = $2 AND status = 'ACTIVE'",
            [itemId, orderId]
        );

        if (itemRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'İade edilecek aktif ürün bulunamadı' });
        }

        const item = itemRes.rows[0];
        const currentQty = item.quantity;
        const qtyToReturn = parseInt(returnQuantity) || 1;

        if (qtyToReturn > currentQty) {
            await client.query('ROLLBACK');
            return res.status(400).json({ message: 'İade miktarı mevcut miktardan fazla olamaz' });
        }

        if (qtyToReturn === currentQty) {
            // Full return of this line item
            await client.query(
                "UPDATE order_items SET status = 'RETURNED', returned_at = NOW(), returned_by = $3 WHERE id = $1 AND order_id = $2",
                [itemId, orderId, userId]
            );
        } else {
            // Partial return: Split the item
            // 1. Reduce quantity of existing item
            await client.query(
                "UPDATE order_items SET quantity = $1 WHERE id = $2",
                [currentQty - qtyToReturn, itemId]
            );

            // 2. Create new item for the returned part
            await client.query(
                "INSERT INTO order_items (order_id, product_id, quantity, price, status, returned_at, returned_by) VALUES ($1, $2, $3, $4, 'RETURNED', NOW(), $5)",
                [orderId, item.product_id, qtyToReturn, item.price, userId]
            );
        }

        const newTotal = await updateOrderTotal(client, orderId);

        await client.query('COMMIT');
        res.json({ message: 'Ürün iade edildi', total: newTotal });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'İade işlemi başarısız' });
    } finally {
        client.release();
    }
};

exports.getKitchenOrders = async (req, res) => {
    try {
        const branchId = req.user.branch_id;

        const query = `
            SELECT o.id, o.table_no, o.created_at,
                   json_agg(json_build_object(
                       'id', oi.id,
                       'product_name', p.name,
                       'quantity', oi.quantity,
                       'status', oi.status,
                       'created_at', oi.created_at
                   ) ORDER BY oi.created_at ASC) as items
            FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            JOIN products p ON oi.product_id = p.id
            WHERE o.branch_id = $1 
              AND o.status = 'OPEN'
              AND oi.status = 'ACTIVE'
            GROUP BY o.id
            ORDER BY o.created_at ASC
        `;

        const result = await pool.query(query, [branchId]);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Mutfak siparişleri alınamadı' });
    }
};

exports.markItemReady = async (req, res) => {
    const client = await pool.connect();
    try {
        const { orderId, itemId } = req.params;
        const branchId = req.user.branch_id;

        const orderCheck = await client.query(
            "SELECT * FROM orders WHERE id = $1 AND branch_id = $2",
            [orderId, branchId]
        );
        if (orderCheck.rows.length === 0) {
            return res.status(404).json({ message: 'Sipariş bulunamadı' });
        }

        await client.query(
            "UPDATE order_items SET status = 'READY' WHERE id = $1 AND order_id = $2",
            [itemId, orderId]
        );

        res.json({ message: 'Ürün hazırlandı' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'İşlem başarısız' });
    } finally {
        client.release();
    }
};
