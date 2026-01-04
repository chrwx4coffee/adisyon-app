const pool = require('../backend/db/db');

async function listUsers() {
    try {
        const res = await pool.query("SELECT username, role, branch_id FROM users WHERE role IN ('cashier', 'branch_manager')");
        console.log(res.rows);
    } catch (e) { console.error(e); }
    process.exit();
}
listUsers();
