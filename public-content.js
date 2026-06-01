async function fetchContent(path) {
    const response = await fetch(path);
    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.message || 'Ошибка загрузки данных');
    }

    return data.items;
}

function safeText(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function formatDateRu(value) {
    if (!value) return '';
    return new Date(value).toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });
}

function ensureNewsModal() {
    let modal = document.querySelector('#newsModal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.className = 'news-modal';
    modal.id = 'newsModal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
        <div class="news-modal__backdrop" data-close-news-modal></div>
        <div class="news-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="newsModalTitle">
            <button type="button" class="news-modal__close" data-close-news-modal aria-label="Закрыть">×</button>
            <img class="news-modal__image" id="newsModalImage" alt="">
            <div class="news-modal__content">
                <div class="news-modal__date" id="newsModalDate"></div>
                <h3 id="newsModalTitle"></h3>
                <p id="newsModalText"></p>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (event) => {
        if (event.target.matches('[data-close-news-modal]')) {
            closeNewsModal();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeNewsModal();
    });

    return modal;
}

function openNewsModal(item) {
    const modal = ensureNewsModal();
    const image = modal.querySelector('#newsModalImage');

    image.src = item.image || '/images/6017224581.jpg';
    image.alt = item.title || 'Новость';
    modal.querySelector('#newsModalDate').textContent = item.date || '';
    modal.querySelector('#newsModalTitle').textContent = item.title || '';
    modal.querySelector('#newsModalText').textContent = item.text || '';

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
}

function closeNewsModal() {
    const modal = document.querySelector('#newsModal');
    if (!modal) return;

    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
}

function bindNewsModalHandlers(newsItems = []) {
    document.querySelectorAll('.read-more').forEach((link, index) => {
        link.addEventListener('click', (event) => {
            event.preventDefault();

            const card = link.closest('.news-card');
            const fallback = {
                title: card?.querySelector('h3')?.textContent || '',
                date: card?.querySelector('.news-date')?.textContent || '',
                text: card?.querySelector('p')?.textContent || '',
                image: card?.querySelector('img')?.getAttribute('src') || ''
            };
            const item = newsItems[index]
                ? {
                    title: newsItems[index].title,
                    date: formatDateRu(newsItems[index].published_at),
                    text: newsItems[index].content,
                    image: newsItems[index].image_url
                }
                : fallback;

            openNewsModal(item);
        });
    });
}

async function renderServices() {
    const grid = document.querySelector('.services-grid');
    if (!grid) return;

    try {
        const services = await fetchContent('/api/content/services');
        if (!services.length) return;

        grid.innerHTML = services.map((service) => `
            <div class="card">
                <h3>${safeText(service.title)}</h3>
                <p>${safeText(service.age || service.description || '')}</p>
            </div>
        `).join('');
    } catch (error) {
        console.warn('Services content fallback:', error.message);
    }
}

async function renderNews() {
    const grid = document.querySelector('.news-grid');
    if (!grid) return;

    try {
        const news = await fetchContent('/api/content/news');
        if (!news.length) return;

        grid.innerHTML = news.map((item) => `
            <div class="news-card">
                <img src="${safeText(item.image_url || '/images/6017224581.jpg')}" alt="${safeText(item.title)}">
                <div class="news-content">
                    <div class="news-date">${formatDateRu(item.published_at)}</div>
                    <h3>${safeText(item.title)}</h3>
                    <p>${safeText(item.content)}</p>
                    <a href="#" class="read-more">Подробнее →</a>
                </div>
            </div>
        `).join('');
        bindNewsModalHandlers(news);
    } catch (error) {
        console.warn('News content fallback:', error.message);
        bindNewsModalHandlers();
    }
}

function bindGalleryFilters() {
    document.querySelectorAll('.filter-btn').forEach((button) => {
        button.addEventListener('click', () => {
            const filter = button.dataset.filter;
            document.querySelectorAll('.filter-btn').forEach((item) => item.classList.remove('active'));
            button.classList.add('active');
            document.querySelectorAll('.gallery-item').forEach((item) => {
                item.style.display = filter === 'all' || item.dataset.category === filter ? 'block' : 'none';
            });
        });
    });
}

async function renderGallery() {
    const grid = document.querySelector('#galleryGrid');
    if (!grid) return;

    try {
        const items = await fetchContent('/api/content/gallery');
        if (!items.length) {
            bindGalleryFilters();
            return;
        }

        grid.innerHTML = items.map((item) => `
            <div class="gallery-item" data-category="${safeText(item.category || 'drawing')}">
                <img src="${safeText(item.image_url)}" alt="${safeText(item.title)}">
                <div class="gallery-overlay">
                    <h3>${safeText(item.title)}</h3>
                    <p>${safeText(item.description || '')}</p>
                </div>
            </div>
        `).join('');

        bindGalleryFilters();
    } catch (error) {
        console.warn('Gallery content fallback:', error.message);
        bindGalleryFilters();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    renderServices();
    renderNews();
    renderGallery();
    if (document.querySelector('.news-grid')) {
        bindNewsModalHandlers();
    }
});
