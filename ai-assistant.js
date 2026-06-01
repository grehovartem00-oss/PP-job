const programs = {
    art: {
        title: 'Изобразительное искусство',
        price: 300,
        supplies: 'альбом для рисования, простой карандаш, ластик, цветные карандаши или фломастеры, фартук или одежда, которую не страшно испачкать'
    },
    english: {
        title: 'Английский язык',
        price: 450,
        supplies: 'тетрадь, ручка, простой карандаш, папка для распечаток'
    },
    school: {
        title: 'Подготовка к школе',
        price: 300,
        supplies: 'тетрадь в клетку, простой карандаш, ластик, цветные карандаши, папка для заданий'
    },
    speech: {
        title: 'Логопед',
        price: 400,
        supplies: 'тетрадь для домашних заданий, ручка или карандаш, папка для материалов'
    }
};

const chatMessages = document.querySelector('#chatMessages');
const chatForm = document.querySelector('#chatForm');
const userQuestion = document.querySelector('#userQuestion');
const quickQuestions = document.querySelectorAll('.quick-questions button');
const programSelect = document.querySelector('#programSelect');
const lessonCount = document.querySelector('#lessonCount');
const priceResult = document.querySelector('#priceResult');

async function loadServicePrices() {
    try {
        const response = await fetch('/api/content/services');
        const data = await response.json();

        if (!response.ok || !data.success) return;

        data.items.forEach((service) => {
            const title = String(service.title || '').toLowerCase();
            if (title.includes('изобраз') || title.includes('рис')) programs.art.price = Number(service.price || programs.art.price);
            if (title.includes('англ')) programs.english.price = Number(service.price || programs.english.price);
            if (title.includes('школ') || title.includes('развив')) programs.school.price = Number(service.price || programs.school.price);
            if (title.includes('логоп')) programs.speech.price = Number(service.price || programs.speech.price);
        });

        updateCalculator();
    } catch (error) {
        console.warn('Service prices fallback:', error.message);
    }
}

function formatPrice(value) {
    return new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
}

function getProgramFromText(text) {
    const normalized = text.toLowerCase();

    if (normalized.includes('англ')) return programs.english;
    if (normalized.includes('логоп')) return programs.speech;
    if (normalized.includes('школ') || normalized.includes('подготов')) return programs.school;
    if (normalized.includes('рис') || normalized.includes('изо') || normalized.includes('худож') || normalized.includes('творч')) return programs.art;

    return programs[programSelect.value] || programs.art;
}

function getLessonCountFromText(text) {
    const match = text.match(/\d+/);
    if (!match) return Number(lessonCount.value) || 8;

    const value = Number(match[0]);
    return Math.min(Math.max(value, 1), 31);
}

function calculateCost(program, count) {
    return program.price * count;
}

function updateCalculator() {
    const program = programs[programSelect.value];
    const count = Math.min(Math.max(Number(lessonCount.value) || 1, 1), 31);
    lessonCount.value = count;
    priceResult.textContent = formatPrice(calculateCost(program, count));
}

function addMessage(author, text) {
    const message = document.createElement('div');
    message.className = `message ${author}`;

    const bubble = document.createElement('div');
    bubble.className = 'message__bubble';
    bubble.textContent = text;

    message.appendChild(bubble);
    chatMessages.appendChild(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return bubble;
}

function buildCostAnswer(question) {
    const program = getProgramFromText(question);
    const count = getLessonCountFromText(question);
    const total = calculateCost(program, count);

    return `Предварительный расчет: ${program.title}, ${count} занятий в месяц.\n${formatPrice(program.price)} за занятие × ${count} = ${formatPrice(total)}.\n\nЕсли занятий будет больше или меньше, напишите количество, и я пересчитаю.`;
}

function buildSuppliesAnswer(question) {
    const program = getProgramFromText(question);

    return `Для первого времени по направлению «${program.title}» обычно достаточно: ${program.supplies}.\n\nЕще желательно взять сменную обувь и удобную одежду. Специальные материалы лучше докупить после первого занятия, когда педагог скажет точный список.`;
}

function buildProgramAnswer() {
    return 'В центре есть изобразительное искусство, английский язык, услуги логопеда и развивающие занятия/подготовка к школе. Напишите возраст ребенка и интересующее направление, и я подскажу, что больше подойдет.';
}

function buildAgeAnswer() {
    return 'Возраст по направлениям: логопед — с 3 лет, развивающие занятия и подготовка к школе — примерно с 4 до 7 лет, изобразительное искусство — с 5 до 12 лет, английский язык — с 7 до 13 лет.';
}

function buildScheduleAnswer() {
    return 'Точное расписание лучше уточнять у администратора, потому что группы могут меняться. Для расчета стоимости напишите количество занятий в месяц, например: «12 занятий по английскому».';
}

function generateAnswer(question) {
    const text = question.toLowerCase();
    const wantsCost = /(стоим|цен|руб|₽|сколько|рассчит|расчет|сумм|оплат|заняти)/.test(text) && /\d/.test(text);
    const wantsSupplies = /(куп|покуп|нужно|надо|взять|материал|перв)/.test(text);
    const wantsPrograms = /(какие|направлен|заняти|круж|услуг|программ)/.test(text) && !/\d/.test(text);
    const wantsAge = /(возраст|лет|скольки)/.test(text);
    const wantsSchedule = /(распис|когда|время|дни)/.test(text);

    if (wantsCost) return buildCostAnswer(question);
    if (wantsSupplies) return buildSuppliesAnswer(question);
    if (wantsAge) return buildAgeAnswer();
    if (wantsPrograms) return buildProgramAnswer();
    if (wantsSchedule) return buildScheduleAnswer();

    return 'Я могу помочь с расчетом стоимости, списком покупок для первого занятия, возрастом и направлениями центра. Например, спросите: «Сколько стоит 8 занятий по рисованию?» или «Что купить для английского?».';
}

async function getRemoteAnswer(question) {
    const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message: question })
    });

    const data = await response.json();

    if (!response.ok || !data.success || !data.answer) {
        throw new Error(data.message || 'AI request failed');
    }

    return data.answer;
}

async function askAssistant(question) {
    const cleanQuestion = question.trim();
    if (!cleanQuestion) return;

    addMessage('user', cleanQuestion);
    userQuestion.value = '';
    const pendingBubble = addMessage('assistant', 'Думаю над ответом...');

    try {
        pendingBubble.textContent = await getRemoteAnswer(cleanQuestion);
    } catch (error) {
        console.warn('AI API fallback:', error.message);
        pendingBubble.textContent = generateAnswer(cleanQuestion);
    }

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatForm.addEventListener('submit', (event) => {
    event.preventDefault();
    askAssistant(userQuestion.value);
});

quickQuestions.forEach((button) => {
    button.addEventListener('click', () => askAssistant(button.dataset.question));
});

programSelect.addEventListener('change', updateCalculator);
lessonCount.addEventListener('input', updateCalculator);

updateCalculator();
loadServicePrices();
addMessage('assistant', 'Здравствуйте! Я помогу рассчитать стоимость занятий за месяц и подскажу, что купить для первого времени. Напишите вопрос или выберите быстрый вариант выше.');
