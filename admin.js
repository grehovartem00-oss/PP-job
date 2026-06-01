const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
const adminMessage = document.querySelector('#adminMessage');
const pageTitle = document.querySelector('#pageTitle');
const pageSubtitle = document.querySelector('#pageSubtitle');

const sectionTitles = {
    dashboard: ['Дашборд', 'Краткая статистика сайта'],
    applications: ['Заявки', 'Заявки, отправленные пользователями'],
    users: ['Пользователи', 'Управление зарегистрированными аккаунтами'],
    services: ['Услуги', 'Управление услугами на главной странице'],
    news: ['Новости', 'Управление новостями сайта'],
    gallery: ['Галерея', 'Управление изображениями галереи']
};

function guardAdmin() {
    if (!token || currentUser.role !== 'admin') {
        alert('Доступ только для администратора');
        window.location.href = '/auth/login.html';
    }
}

function showMessage(text, type = 'success') {
    adminMessage.textContent = text;
    adminMessage.className = `admin-message ${type}`;

    if (text) {
        window.setTimeout(() => {
            adminMessage.textContent = '';
            adminMessage.className = 'admin-message';
        }, 3500);
    }
}

async function api(path, options = {}) {
    const response = await fetch(path, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
        throw new Error(data.message || 'Ошибка запроса');
    }

    return data;
}

function formatDate(value) {
    if (!value) return '-';
    return new Date(value).toLocaleDateString('ru-RU');
}

function escapeHtml(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function getFormData(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    form.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
        data[checkbox.name] = checkbox.checked;
    });
    ['price', 'sort_order'].forEach((field) => {
        if (Object.prototype.hasOwnProperty.call(data, field)) {
            data[field] = Number(data[field] || 0);
        }
    });
    return data;
}

function fillForm(formId, item) {
    const form = document.querySelector(`#${formId}`);
    Object.entries(item).forEach(([key, value]) => {
        const input = form.elements[key];
        if (!input) return;

        if (input.type === 'checkbox') {
            input.checked = Boolean(value);
        } else if (input.type === 'date' && value) {
            input.value = String(value).slice(0, 10);
        } else {
            input.value = value ?? '';
        }
    });
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetForm(formId) {
    const form = document.querySelector(`#${formId}`);
    form.reset();
    form.elements.id.value = '';
}

function statusSelect(id, status) {
    const options = {
        new: 'Новая',
        in_work: 'В работе',
        done: 'Готово',
        cancelled: 'Отменена'
    };

    return `
        <select data-application-status="${id}">
            ${Object.entries(options).map(([value, label]) => `
                <option value="${value}" ${value === status ? 'selected' : ''}>${label}</option>
            `).join('')}
        </select>
    `;
}

async function loadDashboard() {
    const data = await api('/api/admin/dashboard');
    document.querySelector('#statApplications').textContent = data.stats.applications;
    document.querySelector('#statUsers').textContent = data.stats.users;
    document.querySelector('#statNews').textContent = data.stats.news;
    document.querySelector('#statServices').textContent = data.stats.services;
    document.querySelector('#statGallery').textContent = data.stats.gallery;

    document.querySelector('#recentApplications').innerHTML = data.recentApplications.map((item) => `
        <tr>
            <td>${formatDate(item.created_at)}</td>
            <td>${escapeHtml(item.fio || item.email || 'Пользователь удален')}</td>
            <td>${escapeHtml(item.service)}</td>
            <td>${escapeHtml(item.status || 'new')}</td>
        </tr>
    `).join('') || '<tr><td colspan="4">Заявок пока нет</td></tr>';
}

async function loadApplications() {
    const data = await api('/api/admin/applications');
    document.querySelector('#applicationsTable').innerHTML = data.items.map((item) => `
        <tr>
            <td>${item.id}</td>
            <td>${formatDate(item.created_at)}</td>
            <td>
                <strong>${escapeHtml(item.fio || 'Без имени')}</strong><br>
                <small>${escapeHtml(item.email || '')} ${escapeHtml(item.phone || '')}</small>
            </td>
            <td>${escapeHtml(item.child_name || '-')}</td>
            <td>${escapeHtml(item.service || '-')}</td>
            <td>${escapeHtml(item.message || '-')}</td>
            <td>${statusSelect(item.id, item.status || 'new')}</td>
            <td><button type="button" class="danger-btn" data-delete-application="${item.id}">Удалить</button></td>
        </tr>
    `).join('') || '<tr><td colspan="8">Заявок пока нет</td></tr>';
}

async function loadUsers() {
    const data = await api('/api/admin/users');
    document.querySelector('#usersTable').innerHTML = data.items.map((item) => `
        <tr>
            <td>${item.id}</td>
            <td><input value="${escapeHtml(item.fio)}" data-user-field="${item.id}:fio"></td>
            <td><input value="${escapeHtml(item.email || '')}" data-user-field="${item.id}:email"></td>
            <td><input value="${escapeHtml(item.phone || '')}" data-user-field="${item.id}:phone"></td>
            <td>
                <select data-user-field="${item.id}:role">
                    <option value="parent" ${item.role === 'parent' ? 'selected' : ''}>parent</option>
                    <option value="admin" ${item.role === 'admin' ? 'selected' : ''}>admin</option>
                </select>
            </td>
            <td>${formatDate(item.created_at)}</td>
            <td class="table-actions">
                <button type="button" data-save-user="${item.id}">Сохранить</button>
                <button type="button" class="danger-btn" data-delete-user="${item.id}">Удалить</button>
            </td>
        </tr>
    `).join('');
}

function renderCards(containerId, items, type) {
    document.querySelector(`#${containerId}`).innerHTML = items.map((item) => `
        <article class="admin-card">
            ${item.image_url ? `<img src="${escapeHtml(item.image_url)}" alt="">` : ''}
            <div>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.description || item.content || item.age || '')}</p>
                <small>${type === 'news' ? formatDate(item.published_at) : `Порядок: ${item.sort_order || 0}`}</small>
            </div>
            <div class="card-actions">
                <button type="button" data-edit-${type}="${item.id}">Редактировать</button>
                <button type="button" class="danger-btn" data-delete-${type}="${item.id}">Удалить</button>
            </div>
        </article>
    `).join('') || '<p class="empty-state">Записей пока нет</p>';
}

let services = [];
let news = [];
let gallery = [];

async function loadServices() {
    const data = await api('/api/admin/services');
    services = data.items;
    renderCards('servicesList', services, 'service');
}

async function loadNews() {
    const data = await api('/api/admin/news');
    news = data.items;
    renderCards('newsList', news, 'news');
}

async function loadGallery() {
    const data = await api('/api/admin/gallery_items');
    gallery = data.items;
    renderCards('galleryList', gallery, 'gallery');
}

async function saveCrud(formId, endpoint, afterSave) {
    const form = document.querySelector(`#${formId}`);
    const payload = getFormData(form);
    const id = payload.id;
    delete payload.id;

    await api(id ? `${endpoint}/${id}` : endpoint, {
        method: id ? 'PATCH' : 'POST',
        body: JSON.stringify(payload)
    });

    resetForm(formId);
    await afterSave();
    await loadDashboard();
    showMessage('Данные сохранены');
}

async function deleteCrud(endpoint, id, afterDelete) {
    if (!confirm('Удалить запись?')) return;

    await api(`${endpoint}/${id}`, { method: 'DELETE' });
    await afterDelete();
    await loadDashboard();
    showMessage('Запись удалена');
}

function openSection(name) {
    document.querySelectorAll('.sidebar-menu button').forEach((button) => {
        button.classList.toggle('active', button.dataset.section === name);
    });
    document.querySelectorAll('.admin-section').forEach((section) => {
        section.classList.toggle('active', section.id === `section-${name}`);
    });

    pageTitle.textContent = sectionTitles[name][0];
    pageSubtitle.textContent = sectionTitles[name][1];

    if (name === 'dashboard') loadDashboard().catch(handleError);
    if (name === 'applications') loadApplications().catch(handleError);
    if (name === 'users') loadUsers().catch(handleError);
    if (name === 'services') loadServices().catch(handleError);
    if (name === 'news') loadNews().catch(handleError);
    if (name === 'gallery') loadGallery().catch(handleError);
}

function handleError(error) {
    console.error(error);
    showMessage(error.message || 'Ошибка', 'error');
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/auth/login.html';
}

window.logout = logout;

document.addEventListener('DOMContentLoaded', () => {
    guardAdmin();
    document.querySelector('#adminName').textContent = currentUser.fio || 'Администратор';

    document.querySelectorAll('.sidebar-menu button').forEach((button) => {
        button.addEventListener('click', () => openSection(button.dataset.section));
    });

    document.querySelectorAll('[data-open-section]').forEach((button) => {
        button.addEventListener('click', () => openSection(button.dataset.openSection));
    });

    document.querySelectorAll('[data-reset-form]').forEach((button) => {
        button.addEventListener('click', () => resetForm(button.dataset.resetForm));
    });

    document.querySelector('#serviceForm').addEventListener('submit', (event) => {
        event.preventDefault();
        saveCrud('serviceForm', '/api/admin/services', loadServices).catch(handleError);
    });

    document.querySelector('#newsForm').addEventListener('submit', (event) => {
        event.preventDefault();
        saveCrud('newsForm', '/api/admin/news', loadNews).catch(handleError);
    });

    document.querySelector('#galleryForm').addEventListener('submit', (event) => {
        event.preventDefault();
        saveCrud('galleryForm', '/api/admin/gallery_items', loadGallery).catch(handleError);
    });

    document.body.addEventListener('click', async (event) => {
        const target = event.target;

        if (target.matches('[data-refresh]')) {
            openSection(target.dataset.refresh);
        }

        if (target.matches('[data-save-user]')) {
            const id = target.dataset.saveUser;
            const payload = {};
            document.querySelectorAll(`[data-user-field^="${id}:"]`).forEach((input) => {
                payload[input.dataset.userField.split(':')[1]] = input.value;
            });
            api(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
                .then(() => showMessage('Пользователь сохранен'))
                .then(loadDashboard)
                .catch(handleError);
        }

        if (target.matches('[data-delete-user]')) {
            const id = target.dataset.deleteUser;
            if (!confirm('Удалить пользователя и его заявки?')) return;
            api(`/api/admin/users/${id}`, { method: 'DELETE' })
                .then(loadUsers)
                .then(loadDashboard)
                .then(() => showMessage('Пользователь удален'))
                .catch(handleError);
        }

        if (target.matches('[data-delete-application]')) {
            deleteCrud('/api/admin/applications', target.dataset.deleteApplication, loadApplications).catch(handleError);
        }

        if (target.matches('[data-edit-service]')) {
            fillForm('serviceForm', services.find((item) => item.id === Number(target.dataset.editService)));
        }

        if (target.matches('[data-delete-service]')) {
            deleteCrud('/api/admin/services', target.dataset.deleteService, loadServices).catch(handleError);
        }

        if (target.matches('[data-edit-news]')) {
            fillForm('newsForm', news.find((item) => item.id === Number(target.dataset.editNews)));
        }

        if (target.matches('[data-delete-news]')) {
            deleteCrud('/api/admin/news', target.dataset.deleteNews, loadNews).catch(handleError);
        }

        if (target.matches('[data-edit-gallery]')) {
            fillForm('galleryForm', gallery.find((item) => item.id === Number(target.dataset.editGallery)));
        }

        if (target.matches('[data-delete-gallery]')) {
            deleteCrud('/api/admin/gallery_items', target.dataset.deleteGallery, loadGallery).catch(handleError);
        }
    });

    document.body.addEventListener('change', (event) => {
        const target = event.target;
        if (target.matches('[data-application-status]')) {
            api(`/api/admin/applications/${target.dataset.applicationStatus}`, {
                method: 'PATCH',
                body: JSON.stringify({ status: target.value })
            })
                .then(() => showMessage('Статус заявки обновлен'))
                .then(loadDashboard)
                .catch(handleError);
        }
    });

    openSection('dashboard');
});
