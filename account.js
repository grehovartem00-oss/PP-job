document.addEventListener('DOMContentLoaded', () => {
    if (!checkAuth()) return;

    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (user.role === 'admin') {
        window.location.href = '/page/admin.html';
        return;
    }

    initTabs();
    fillUserData(user);
    bindDemoForms();
    bindApplicationForm();
    loadApplications();
});

function initTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach((button) => {
        button.addEventListener('click', () => {
            tabButtons.forEach((item) => item.classList.remove('active'));
            tabContents.forEach((content) => {
                content.style.display = 'none';
            });

            button.classList.add('active');
            document.querySelector(`#tab-${button.dataset.tab}`).style.display = 'block';
        });
    });
}

function fillUserData(user) {
    document.querySelector('#user-greeting').textContent = `${user.fio || 'Пользователь'}, вы успешно авторизовались`;
    document.querySelector('#fio').value = user.fio || '';
    document.querySelector('#email').value = user.email || '';
}

function bindDemoForms() {
    document.querySelector('#parent-form').addEventListener('submit', (event) => {
        event.preventDefault();
        alert('Данные родителя сохранены локально');
    });

    document.querySelector('#child-form').addEventListener('submit', (event) => {
        event.preventDefault();
        alert('Данные ребенка сохранены локально');
    });
}

function bindApplicationForm() {
    document.querySelector('#application-form').addEventListener('submit', async (event) => {
        event.preventDefault();

        const token = localStorage.getItem('token');
        const service = document.querySelector('#service').value;
        const message = document.querySelector('#message').value.trim();
        const childName = document.querySelector('#child-name').value.trim();

        if (!service) {
            alert('Выберите услугу');
            return;
        }

        try {
            const response = await fetch('/api/applications', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    child_name: childName || 'Не указано',
                    service,
                    message
                })
            });
            const data = await response.json();

            if (!response.ok || !data.success) {
                alert(data.message || 'Не удалось отправить заявку');
                return;
            }

            alert('Заявка успешно отправлена');
            event.target.reset();
            loadApplications();
        } catch (error) {
            console.error('Application submit error:', error);
            alert('Ошибка соединения с сервером');
        }
    });
}

async function loadApplications() {
    const container = document.querySelector('#applications-list');
    const token = localStorage.getItem('token');

    try {
        const response = await fetch('/api/applications', {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Ошибка загрузки заявок');
        }

        if (!data.applications.length) {
            container.innerHTML = '<p style="color:#666; font-style:italic;">Пока нет активных заявок.</p>';
            return;
        }

        container.innerHTML = data.applications.map((item) => `
            <div class="application-card">
                <strong>${item.service || 'Услуга не указана'}</strong>
                <p>Ребенок: ${item.child_name || 'Не указано'}</p>
                <p>Сообщение: ${item.message || 'Нет сообщения'}</p>
                <small>Статус: ${item.status || 'new'} · ${new Date(item.created_at).toLocaleDateString('ru-RU')}</small>
            </div>
        `).join('');
    } catch (error) {
        console.error('Applications load error:', error);
        container.innerHTML = '<p style="color:#c0392b;">Не удалось загрузить заявки.</p>';
    }
}
