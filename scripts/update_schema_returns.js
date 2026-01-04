const pool = require('../backend/db/db');

async function migrate() {
    const client = await pool.connect();
    try {
        console.log('Starting migration...');
        await client.query('BEGIN');

        // Check if column exists to avoid errors on re-run
        const check = await client.query("SELECT column_name FROM information_schema.columns WHERE table_name='order_items' AND column_name='status'");

        if (check.rows.length === 0) {
            await client.query(`
                ALTER TABLE order_items 
                ADD COLUMN status VARCHAR(50) DEFAULT 'ACTIVE', 
                ADD COLUMN returned_at TIMESTAMP,
                ADD COLUMN returned_by INTEGER;
            `);
            console.log('Columns added to order_items.');
        } else {
            console.log('Columns already exist.');
        }

        await client.query('COMMIT');
        console.log('Migration successful');
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', err);
    } finally {
        client.release();
        pool.end();
    }
}

migrate();
