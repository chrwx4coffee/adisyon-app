const pool = require('./db/db');

async function migrate() {
    try {
        await pool.query('ALTER TABLE branches ADD COLUMN IF NOT EXISTS phone VARCHAR(20)');
        console.log('Added phone column to branches table');
    } catch (err) {
        console.error('Error adding phone column:', err);
    } finally {
        process.exit();
    }
}

migrate();
