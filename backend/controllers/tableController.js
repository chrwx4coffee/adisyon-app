const pool = require('../db/db');

exports.updateTable = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { id } = req.params;
        const { chair_count, restricted_product_ids, allowed_product_ids, table_no } = req.body;

        // Update basic info (including name/table_no)
        await client.query('UPDATE tables SET chair_count = COALESCE($1, chair_count), table_no = COALESCE($2, table_no) WHERE id = $3', [chair_count, table_no, id]);

        // Update restrictions
        // Remove existing TABLE level restrictions (both block and allow)
        await client.query('DELETE FROM product_restrictions WHERE (restriction_level = $1 OR restriction_level = $2) AND entity_id = $3', ['TABLE', 'TABLE_ALLOW', id]);

        // Add Blocks
        if (restricted_product_ids && restricted_product_ids.length > 0) {
            for (let pid of restricted_product_ids) {
                await client.query(
                    'INSERT INTO product_restrictions (product_id, restriction_level, entity_id) VALUES ($1, $2, $3)',
                    [pid, 'TABLE', id]
                );
            }
        }

        // Add Allows (Overrides)
        if (allowed_product_ids && allowed_product_ids.length > 0) {
            for (let pid of allowed_product_ids) {
                await client.query(
                    'INSERT INTO product_restrictions (product_id, restriction_level, entity_id) VALUES ($1, $2, $3)',
                    [pid, 'TABLE_ALLOW', id]
                );
            }
        }

        await client.query('COMMIT');
        res.json({ message: 'Masa güncellendi' });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Masa güncellenemedi' });
    } finally {
        client.release();
    }
};

exports.getTableDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM tables WHERE id = $1', [id]);
        if (!result.rows[0]) return res.status(404).json({ message: 'Masa bulunamadı' });

        const table = result.rows[0];

        // Fetch restrictions
        const restrictionsRes = await pool.query(
            'SELECT product_id, restriction_level FROM product_restrictions WHERE (restriction_level = $1 OR restriction_level = $2) AND entity_id = $3',
            ['TABLE', 'TABLE_ALLOW', id]
        );
        table.restricted_product_ids = restrictionsRes.rows.filter(r => r.restriction_level === 'TABLE').map(r => r.product_id);
        table.allowed_product_ids = restrictionsRes.rows.filter(r => r.restriction_level === 'TABLE_ALLOW').map(r => r.product_id);

        res.json(table);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Masa bilgisi alınamadı' });
    }
};
