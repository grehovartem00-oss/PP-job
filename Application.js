const pool = require('../config/db');

class Application {
    static async create({ user_id, child_name, service, message }) {
        const result = await pool.query(
            `INSERT INTO applications (user_id, child_name, service, message)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [user_id, child_name, service, message]
        );

        return result.rows[0];
    }

    static async getByUser(userId) {
        const result = await pool.query(
            'SELECT * FROM applications WHERE user_id = $1 ORDER BY created_at DESC',
            [userId]
        );

        return result.rows;
    }
}

module.exports = Application;
