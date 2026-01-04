const pool = require('../db/db');
const fs = require('fs');

exports.getSettings = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM app_settings ORDER BY id ASC LIMIT 1');
        if (result.rows.length === 0) {
            // Should be seeded by schema, but handle empty case
            return res.json({ logo_url: null, theme: 'light' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Ayarlar alınamadı" });
    }
};

exports.updateSettings = async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const { theme } = req.body;
        let logo_url = null;

        if (req.file) {
            logo_url = '/images/' + req.file.filename;
        }

        // We assume there is always one row with ID 1 (or we just take the first one)
        // But let's be safe and check if it exists, otherwise insert
        const check = await client.query('SELECT * FROM app_settings LIMIT 1');

        let result;
        if (check.rows.length === 0) {
            result = await client.query(
                'INSERT INTO app_settings (logo_url, theme) VALUES ($1, $2) RETURNING *',
                [logo_url, theme || 'light']
            );
        } else {
            const currentSettings = check.rows[0];
            const newLogoUrl = logo_url || currentSettings.logo_url;
            const newTheme = theme || currentSettings.theme;

            result = await client.query(
                'UPDATE app_settings SET logo_url = $1, theme = $2 WHERE id = $3 RETURNING *',
                [newLogoUrl, newTheme, currentSettings.id]
            );
        }

        await client.query('COMMIT');
        res.json(result.rows[0]);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ message: "Ayarlar güncellenemedi" });
    } finally {
        client.release();
    }
};
