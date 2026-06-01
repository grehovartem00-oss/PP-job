const pool = require('../config/db');
const bcrypt = require('bcryptjs');

class User {
    static normalizePhone(phone) {
        if (!phone) return phone;
        let cleaned = phone.replace(/\D/g, '');
        if (cleaned.startsWith('8') && cleaned.length === 11) {
            cleaned = '7' + cleaned.substring(1);
        }
        if (cleaned.length === 11 && cleaned.startsWith('7')) {
            return '+' + cleaned;
        }
        return phone;
    }

    static async findExisting(email, phone) {
        const normalizedPhone = this.normalizePhone(phone);
        const result = await pool.query(
            'SELECT id, email, phone FROM users WHERE email = $1 OR phone = $2 OR phone = $3',
            [email, phone, normalizedPhone]
        );
        return result.rows[0];
    }

    static async register({ fio, email, phone, password }) {
        const hashedPassword = await bcrypt.hash(password, 10);
        const normalizedPhone = this.normalizePhone(phone);

        const result = await pool.query(
            `INSERT INTO users (fio, email, phone, password) 
             VALUES ($1, $2, $3, $4) 
             RETURNING id, fio, email, phone, role, created_at`,
            [fio, email, normalizedPhone, hashedPassword]
        );
        return result.rows[0];
    }

    static async login(identifier, password) {
        const normalized = this.normalizePhone(identifier);
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1 OR phone = $1 OR phone = $2',
            [identifier, normalized]
        );

        const user = result.rows[0];
        if (!user) return null;

        const isMatch = await bcrypt.compare(password, user.password);
        return isMatch ? user : null;
    }

    static async findByIdentifier(identifier) {
        const normalized = this.normalizePhone(identifier);
        const result = await pool.query(
            'SELECT id, email, phone FROM users WHERE email = $1 OR phone = $1 OR phone = $2',
            [identifier, normalized]
        );

        return result.rows[0];
    }

    static async updatePassword(userId, password) {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `UPDATE users
             SET password = $1
             WHERE id = $2
             RETURNING id, email, phone, role`,
            [hashedPassword, userId]
        );

        return result.rows[0];
    }
}

module.exports = User;
