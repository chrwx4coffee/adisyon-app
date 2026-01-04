const pool = require('../db/db');

exports.getCategories = async (req, res) => {
    try {
        const branchId = req.user.branch_id;
        // Admins might want to see all or specific branch, but for now stick to user context branch
        // If admin wants to see all, they usually switch context or filter. 
        // Let's support query override if admin.
        let targetBranchId = branchId;
        if (req.user.role === 'admin' && req.query.branch_id) {
            targetBranchId = req.query.branch_id;
        }

        const result = await pool.query('SELECT * FROM categories WHERE branch_id = $1 ORDER BY name ASC', [targetBranchId]);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Kategoriler alınamadı' });
    }
};

exports.createCategory = async (req, res) => {
    try {
        const { name } = req.body;
        // If admin creates, they must specify branch_id or it uses their context (which might be null or global?)
        // Assuming admin selects a branch context or we pass it in body.

        let branchId = req.user.branch_id;
        if (req.user.role === 'admin' && req.body.branch_id) {
            branchId = req.body.branch_id;
        }

        if (!branchId) {
            return res.status(400).json({ message: 'Şube bilgisi gerekli' });
        }

        if (name.trim() === 'Genel') {
            return res.status(400).json({ message: "'Genel' isminde kategori zaten mevcut ve otomatik oluşturulur." });
        }

        const result = await pool.query(
            'INSERT INTO categories (name, branch_id) VALUES ($1, $2) RETURNING *',
            [name, branchId]
        );
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Kategori oluşturulamadı' });
    }
};

exports.updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;
        // Check ownership? Assuming authMiddleware handles branch scoping via logic or we trust id access for now.
        // Ideally verify the category belongs to the user's branch (or admin access).

        const result = await pool.query(
            'UPDATE categories SET name = $1 WHERE id = $2 RETURNING *',
            [name, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Kategori bulunamadı' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Kategori güncellenemedi' });
    }
};

exports.deleteCategory = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { id } = req.params;
        const branchId = req.user.branch_id;

        // 1. Get Category Details
        const catRes = await client.query('SELECT * FROM categories WHERE id = $1 AND branch_id = $2', [id, branchId]);
        if (catRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Kategori bulunamadı' });
        }
        const categoryToDelete = catRes.rows[0];

        // 2. Prevent "Genel" deletion
        if (categoryToDelete.name === 'Genel') {
            await client.query('ROLLBACK');
            return res.status(400).json({ message: "'Genel' kategorisi silinemez." });
        }

        // 3. Find "Genel" category id
        const generalRes = await client.query('SELECT id FROM categories WHERE branch_id = $1 AND name = $2', [branchId, 'Genel']);
        if (generalRes.rows.length === 0) {
            // Should not happen if seeded, but fallback safety
            await client.query('ROLLBACK');
            return res.status(500).json({ message: "'Genel' kategorisi bulunamadı." });
        }
        const generalCategoryId = generalRes.rows[0].id;

        // 4. Update products to "Genel"
        await client.query('UPDATE products SET category_id = $1 WHERE category_id = $2 AND branch_id = $3', [generalCategoryId, id, branchId]);

        // 5. Delete category
        await client.query('DELETE FROM categories WHERE id = $1', [id]);

        await client.query('COMMIT');
        res.json({ message: 'Kategori silindi ve ürünler "Genel" kategorisine aktarıldı.' });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Kategori silinemedi' });
    } finally {
        client.release();
    }
};
