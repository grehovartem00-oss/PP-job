const express = require('express');
const crypto = require('crypto');
const pool = require('../config/db');

const router = express.Router();

const AUTH_URL = process.env.GIGACHAT_AUTH_URL || 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth';
const CHAT_URL = process.env.GIGACHAT_CHAT_URL || 'https://gigachat.devices.sberbank.ru/api/v1/chat/completions';
const MODEL = process.env.GIGACHAT_MODEL || 'GigaChat';
const SCOPE = process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS';

let cachedToken = null;
let tokenExpiresAt = 0;

const centerContext = `
Ты онлайн-помощник детского центра "Новые грани" в Оренбурге.
Отвечай дружелюбно, кратко и по делу для родителей.

Информация центра:
- Дети: от 3 до 13 лет.
- Направления: изобразительное искусство, английский язык, логопед, подготовка к школе и развивающие занятия.
- Возраст: логопед с 3 лет; подготовка к школе примерно с 4 до 7 лет; изобразительное искусство с 5 до 12 лет; английский язык с 7 до 13 лет.
- Адрес: Оренбургская область, г. Оренбург, ул. Желябова 25/1.

Если родитель спрашивает стоимость, умножь цену занятия на количество занятий в месяц и покажи формулу.
Если направление не указано, уточни направление или используй первую подходящую услугу как пример.
Если спрашивают, что купить для первого времени, посоветуй сменную обувь, удобную одежду, тетрадь или папку; для рисования альбом, карандаш, ластик и фартук; остальное уточнить после пробного занятия.
Не выдумывай расписание, телефоны, акции и окончательные цены. Говори, что точные условия лучше уточнить у администратора.
`;

function getAuthKey() {
    return process.env.GIGACHAT_AUTH_KEY || process.env.GIGACODE_AUTH_KEY || '';
}

async function getServicesContext() {
    try {
        const result = await pool.query(
            'SELECT title, age, description, price FROM services WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC'
        );

        if (!result.rows.length) return '';

        return `\nАктуальные услуги и цены из админ-панели:\n${result.rows.map((service) => (
            `- ${service.title}: ${service.price || 0} рублей за занятие; ${service.age || ''}; ${service.description || ''}`
        )).join('\n')}\n`;
    } catch (error) {
        console.warn('AI services context fallback:', error.message);
        return '';
    }
}

async function getAccessToken() {
    const authKey = getAuthKey();

    if (!authKey) {
        throw new Error('GIGACHAT_AUTH_KEY is not configured');
    }

    if (cachedToken && Date.now() < tokenExpiresAt - 60000) {
        return cachedToken;
    }

    const response = await fetch(AUTH_URL, {
        method: 'POST',
        headers: {
            Authorization: `Basic ${authKey}`,
            RqUID: crypto.randomUUID(),
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({ scope: SCOPE })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.access_token) {
        throw new Error(data.message || `GigaChat auth failed with status ${response.status}`);
    }

    cachedToken = data.access_token;
    tokenExpiresAt = Number(data.expires_at) || Date.now() + 25 * 60 * 1000;

    return cachedToken;
}

async function askGigaChat(message) {
    const token = await getAccessToken();
    const servicesContext = await getServicesContext();

    const response = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: MODEL,
            messages: [
                { role: 'system', content: centerContext + servicesContext },
                { role: 'user', content: message }
            ],
            temperature: 0.35,
            max_tokens: 900
        })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || `GigaChat request failed with status ${response.status}`);
    }

    const answer = data.choices?.[0]?.message?.content;

    if (!answer) {
        throw new Error('GigaChat returned an empty answer');
    }

    return answer;
}

router.post('/chat', async (req, res) => {
    try {
        const message = String(req.body.message || '').trim();

        if (!message) {
            return res.status(400).json({
                success: false,
                message: 'Введите вопрос'
            });
        }

        const answer = await askGigaChat(message);

        res.json({
            success: true,
            answer
        });
    } catch (error) {
        console.error('AI route error:', error.message);
        res.status(503).json({
            success: false,
            message: 'ИИ временно недоступен'
        });
    }
});

module.exports = router;
