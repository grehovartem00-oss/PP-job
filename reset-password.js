const resetForm = document.querySelector('#resetForm');
const formMessage = document.querySelector('#formMessage');
const submitButton = document.querySelector('.reset-btn');

function showMessage(text, type) {
    formMessage.textContent = text;
    formMessage.className = `form-message ${type}`;
}

resetForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const formData = new FormData(resetForm);
    const payload = {
        identifier: String(formData.get('identifier') || '').trim(),
        password: String(formData.get('password') || ''),
        confirmPassword: String(formData.get('confirmPassword') || '')
    };

    if (payload.password !== payload.confirmPassword) {
        showMessage('Пароли не совпадают', 'error');
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Сохраняем...';
    showMessage('', '');

    try {
        const response = await fetch('/api/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(data.message || 'Не удалось изменить пароль', 'error');
            return;
        }

        showMessage(data.message, 'success');
        resetForm.reset();

        window.setTimeout(() => {
            window.location.href = '/auth/login.html';
        }, 1800);
    } catch (error) {
        console.error('Reset password error:', error);
        showMessage('Ошибка соединения с сервером', 'error');
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Изменить пароль';
    }
});
