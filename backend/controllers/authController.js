const pool = require('../db/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
    const { username, password } = req.body;

    try {
        const result = await pool.query(
            'SELECT * FROM users WHERE username = $1',
            [username]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ message: "Kullanıcı bulunamadı" });
        }

        const user = result.rows[0];

        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(400).json({ message: "Şifre hatalı" });
        }

        const token = jwt.sign(
            { id: user.id, role: user.role, branch_id: user.branch_id },
            process.env.SECRET_KEY,
            { expiresIn: "12h" }
        );

        res.json({
            token,
            role: user.role,
            branch_id: user.branch_id
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Sunucu hatası" });
    }
};
