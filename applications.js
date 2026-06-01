const express = require('express');
const jwt = require('jsonwebtoken');
const Application = require('../models/Application');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey1234567890';

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, message: 'Нет токена авторизации' });
    }

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (error) {
        return res.status(403).json({ success: false, message: 'Недействительный или истекший токен' });
    }
}

router.get('/', authenticateToken, async (req, res) => {
    try {
        const applications = await Application.getByUser(req.user.id);
        res.json({ success: true, applications });
    } catch (error) {
        console.error('Applications load error:', error);
        res.status(500).json({ success: false, message: 'Ошибка сервера' });
    }
});

router.post('/', authenticateToken, async (req, res) => {
    try {
        const { child_name, service, message } = req.body;

        if (!service) {
            return res.status(400).json({ success: false, message: 'Выберите услугу' });
        }

        const application = await Application.create({
            user_id: req.user.id,
            child_name: child_name || 'Не указано',
            service,
            message: message || ''
        });

        res.status(201).json({
            success: true,
            message: 'Заявка успешно отправлена',
            application
        });
    } catch (error) {
        console.error('Application create error:', error);
        res.status(500).json({ success: false, message: 'Ошибка сервера' });
    }
});

module.exports = router;
