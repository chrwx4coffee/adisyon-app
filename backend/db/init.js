const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const pool = require('./db');
const bcrypt = require('bcrypt');

const initDb = async () => {
    try {
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        console.log('Applying schema...');
        await pool.query(schemaSql);
        console.log('Schema applied successfully.');

        // Seed initial data if not exists
        // Check if admin exists
        const adminCheck = await pool.query("SELECT * FROM users WHERE role = 'admin'");
        if (adminCheck.rows.length === 0) {
            console.log('Seeding initial data...');

            // Create a default branch
            const branchRes = await pool.query(
                "INSERT INTO branches (name, address) VALUES ($1, $2) RETURNING id",
                ['Merkez Şube', 'Istanbul']
            );
            const branchId = branchRes.rows[0].id;
            console.log(`Created default branch with ID: ${branchId}`);

            // Create users for each role
            const salt = await bcrypt.genSalt(10);
            const password = await bcrypt.hash('123456', salt);

            const roles = ['admin', 'cashier', 'waiter', 'kitchen', 'branch_manager'];

            for (const role of roles) {
                await pool.query(
                    "INSERT INTO users (username, password_hash, role, branch_id) VALUES ($1, $2, $3, $4)",
                    [`${role}`, password, role, branchId]
                );
                console.log(`Created user: ${role}`);
            }
        } else {
            console.log('Database already seeded.');
        }

    } catch (err) {
        console.error('Error initializing database:', err);
    } finally {
        await pool.end();
    }
};

initDb();
