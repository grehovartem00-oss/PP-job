let currentUser = null;

function checkAuth() {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
        return false;
    }

    currentUser = JSON.parse(userData);
    return true;
}

function logout() {
    if (!confirm('Выйти из аккаунта?')) return;

    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    window.location.href = '/auth/login.html';
}

function renderAuthMenu() {
    const menu = document.querySelector('.menu');
    if (!menu || !checkAuth()) return;

    const accountHref = currentUser.role === 'admin' ? '/page/admin.html' : '/account.html';
    menu.innerHTML = `
        <li><a href="/main.html">Главная</a></li>
        <li><a href="/page/gallery.html">Галерея</a></li>
        <li><a href="/page/news.html">Новости</a></li>
        <li><a href="/page/ai-assistant.html">ИИ-помощник</a></li>
        <li><a href="${accountHref}">Личный кабинет</a></li>
        <li><a href="#" onclick="logout()" style="color:#e74c3c;">Выйти</a></li>
    `;
}

document.addEventListener('DOMContentLoaded', renderAuthMenu);

window.checkAuth = checkAuth;
window.logout = logout;
