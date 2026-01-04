const pool = require('../db/db');

exports.getFloors = async (req, res) => {
    try {
        const branchId = req.user.branch_id;
        // Fetch floors
        const floorsResult = await pool.query('SELECT * FROM floors WHERE branch_id = $1 ORDER BY id ASC', [branchId]);
        const floors = floorsResult.rows;

        // Fetch tables for these floors
        for (let floor of floors) {
            const tablesRes = await pool.query('SELECT * FROM tables WHERE floor_id = $1 ORDER BY id ASC', [floor.id]);
            floor.tables = tablesRes.rows;

            // Fetch restrictions for floor
            const restrictionsRes = await pool.query(
                'SELECT product_id FROM product_restrictions WHERE restriction_level = $1 AND entity_id = $2',
                ['FLOOR', floor.id]
            );
            floor.restricted_product_ids = restrictionsRes.rows.map(r => r.product_id);
        }

        res.json(floors);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Katlar alınamadı' });
    }
};

exports.createFloor = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const branchId = req.user.branch_id;
        const { name, table_count, restricted_product_ids } = req.body;

        const floorRes = await client.query(
            'INSERT INTO floors (branch_id, name) VALUES ($1, $2) RETURNING id, name',
            [branchId, name]
        );
        const floor = floorRes.rows[0];

        // Create initial tables
        if (table_count > 0) {
            for (let i = 1; i <= table_count; i++) {
                const tableName = `${name} ${i}`;
                await client.query(
                    'INSERT INTO tables (floor_id, table_no, chair_count) VALUES ($1, $2, $3)',
                    [floor.id, tableName, 4] // Default 4 chairs
                );
            }
        }

        // Add restrictions
        if (restricted_product_ids && restricted_product_ids.length > 0) {
            for (let pid of restricted_product_ids) {
                await client.query(
                    'INSERT INTO product_restrictions (product_id, restriction_level, entity_id) VALUES ($1, $2, $3)',
                    [pid, 'FLOOR', floor.id]
                );
            }
        }

        await client.query('COMMIT');
        res.json(floor);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Kat oluşturulamadı' });
    } finally {
        client.release();
    }
};

exports.deleteFloor = async (req, res) => {
    try {
        const { id } = req.params;
        // Cascade delete should handle tables and restrictions usually, but restriction table references floors.
        // My schema for restrictions: entity_id is INTEGER but no Foreign Key constraint strictly to floors/tables because it's polymorphic-ish (checked in app logic, or triggers, or separate FKs).
        // Actually, schema I wrote: "entity_id INTEGER NOT NULL". No FK to floors(id). So I must manually delete restrictions.
        // Tables have FK to floors ON DELETE CASCADE, so tables go automatically.
        // But what about restrictions for Tables that are deleted? They also have no FK.
        // I need to clean up:
        // 1. Floor restrictions
        // 2. Table restrictions (for tables in this floor)
        // 3. Delete floor (Tables cascade)

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Get all table IDs to delete their restrictions
            const tablesRes = await client.query('SELECT id FROM tables WHERE floor_id = $1', [id]);
            const tableIds = tablesRes.rows.map(t => t.id);

            // Delete restrictions for these tables
            if (tableIds.length > 0) {
                await client.query('DELETE FROM product_restrictions WHERE restriction_level = $1 AND entity_id = ANY($2)', ['TABLE', tableIds]);
            }

            // Delete restrictions for this floor
            await client.query('DELETE FROM product_restrictions WHERE restriction_level = $1 AND entity_id = $2', ['FLOOR', id]);

            // Delete floor (tables cascade)
            await client.query('DELETE FROM floors WHERE id = $1', [id]);

            await client.query('COMMIT');
            res.json({ message: 'Kat silindi' });

        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Kat silinemedi' });
    }
};

exports.updateFloor = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { id } = req.params;
        const { name, restricted_product_ids } = req.body;

        await client.query('UPDATE floors SET name = $1 WHERE id = $2', [name, id]);

        // Update restrictions: Delete all, re-insert
        await client.query('DELETE FROM product_restrictions WHERE restriction_level = $1 AND entity_id = $2', ['FLOOR', id]);

        if (restricted_product_ids && restricted_product_ids.length > 0) {
            for (let pid of restricted_product_ids) {
                await client.query(
                    'INSERT INTO product_restrictions (product_id, restriction_level, entity_id) VALUES ($1, $2, $3)',
                    [pid, 'FLOOR', id]
                );
            }
        }

        await client.query('COMMIT');
        res.json({ message: 'Kat güncellendi' });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: 'Kat güncellenemedi' });
    } finally {
        client.release();
    }
};
