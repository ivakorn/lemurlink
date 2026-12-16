import { shortenUrl } from './api.js';

const form = document.getElementById('shortenForm');
const longUrlInput = document.getElementById('longUrl');
const shortenBtn = document.getElementById('shortenBtn');
const errorMessage = document.getElementById('errorMessage');
const flyingLink = document.getElementById('flyingLink');
const lemurWrapper = document.getElementById('lemurWrapper');
const holeOverlay = document.getElementById('holeOverlay');
const outputZone = document.getElementById('outputZone');
const shortUrlResult = document.getElementById('shortUrlResult');
const copyBtn = document.getElementById('copyBtn');

let closeHoleTimer = null;

/**
 * Вспомогательная функция задержки для синхронизации анимаций
 */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Проверка корректности URL
 */
function isValidHttpUrl(string) {
  if (/\s/.test(string)) return false;

  try {
    const url = new URL(string);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

function showError(text) {
  errorMessage.textContent = text;
  errorMessage.classList.add('visible');
  longUrlInput.classList.remove('invalid');
  void longUrlInput.offsetWidth; // перезапуск анимации тряски
  longUrlInput.classList.add('invalid');
}

function clearError() {
  errorMessage.textContent = '';
  errorMessage.classList.remove('visible');
  longUrlInput.classList.remove('invalid');
}

/**
 * Полный цикл: запрос в API + покадровая анимация лемура
 */
async function handleShorten(longUrl) {
  clearError();
  clearTimeout(closeHoleTimer);

  // Сбрасываем предыдущее состояние
  shortenBtn.disabled = true;
  outputZone.classList.remove('popped');
  holeOverlay.classList.remove('active');

  // Запускаем запрос к бэкенду параллельно с началом анимации
  const apiPromise = shortenUrl(longUrl).then(
    (data) => ({ ok: true, data }),
    (error) => ({ ok: false, error }),
  );

  // Шаг 1: Капсула со ссылкой летит в рот (0ms -> 750ms)
  flyingLink.textContent = longUrl;
  flyingLink.classList.remove('animate-eat');
  void flyingLink.offsetWidth;
  flyingLink.classList.add('animate-eat');

  await wait(750);

  // Шаг 2: Лемур «переваривает», пока мы ждём минимальную паузу и ответ API
  lemurWrapper.classList.add('digesting');

  try {
    // Ждём одновременно минимум 550мс анимации и ответ от сервера
    const [settled] = await Promise.all([apiPromise, wait(550)]);

    lemurWrapper.classList.remove('digesting');

    if (!settled.ok) {
      throw settled.error;
    }

    const result = settled.data;

    // Шаг 3: Раскрываем ореол
    holeOverlay.classList.add('active');
    await wait(250);

    // Шаг 4: Вылетает готовая сокращённая ссылка из API
    shortUrlResult.href = result.shortUrl;
    shortUrlResult.textContent = result.shortUrl.replace(/^https?:\/\//, '');
    outputZone.classList.add('popped');

    // Шаг 5: Через 1.8 секунды плавно закрываем ореол
    closeHoleTimer = setTimeout(() => {
      holeOverlay.classList.remove('active');
    }, 1800);
  } catch (error) {
    // Если API вернул ошибку (например, 400 или сервер недоступен)
    lemurWrapper.classList.remove('digesting');
    holeOverlay.classList.remove('active');
    showError(error.message || 'Не удалось сократить ссылку');
  } finally {
    shortenBtn.disabled = false;
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const rawValue = longUrlInput.value.trim();

  if (!rawValue) {
    showError('Введите ссылку, чтобы лемуру было что съесть');
    longUrlInput.focus();
    return;
  }

  // Если пользователь ввёл домен без протокола, аккуратно подставим https://
  const normalizedUrl = /^https?:\/\//i.test(rawValue) ? rawValue : `https://${rawValue}`;

  if (!isValidHttpUrl(normalizedUrl)) {
    showError('Похоже, это некорректный URL');
    longUrlInput.focus();
    return;
  }

  handleShorten(normalizedUrl);
});

copyBtn.addEventListener('click', async () => {
  const urlToCopy = shortUrlResult.href;
  if (!urlToCopy || urlToCopy === '#') return;

  try {
    await navigator.clipboard.writeText(urlToCopy);
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Скопировано!';
    copyBtn.classList.add('copied');

    setTimeout(() => {
      copyBtn.textContent = originalText;
      copyBtn.classList.remove('copied');
    }, 2000);
  } catch {
    showError('Не удалось скопировать в буфер обмена');
  }
});
