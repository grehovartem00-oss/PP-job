const express = require('express');
const pool = require('../config/db');

const router = express.Router();

router.get('/services', async (req, res) => {
    const result = await pool.query(
        'SELECT * FROM services WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC'
    );
    res.json({ success: true, items: result.rows });
});

router.get('/news', async (req, res) => {
    const result = await pool.query(
        'SELECT * FROM news WHERE is_published = TRUE ORDER BY published_at DESC, id DESC'
    );
    res.json({ success: true, items: result.rows });
});

router.get('/gallery', async (req, res) => {
    const result = await pool.query(
        'SELECT * FROM gallery_items WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC'
    );
    res.json({ success: true, items: result.rows });
});

module.exports = router;
