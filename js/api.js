// Базовый адрес бэкенда (поменяй порт/путь под свой сервер)
const API_BASE_URL = 'http://localhost:8000/api';

/**
 * Отправляет длинную ссылку на бэкенд и получает сокращённую.
 * Ожидаемый ответ сервера: { "shortUrl": "https://lemur.ly/x7k9p", "code": "x7k9p" }
 *
 * @param {string} longUrl
 * @returns {Promise<{ shortUrl: string, code: string }>}
 */
export async function shortenUrl(longUrl) {
  const response = await fetch(`${API_BASE_URL}/shorten`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({ url: longUrl }),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    // На случай, если сервер вернул пустое тело при ошибке
  }

  if (!response.ok) {
    const message = data?.error || data?.message || `Ошибка сервера (${response.status})`;
    throw new Error(message);
  }

  if (!data?.shortUrl) {
    throw new Error('Сервер не вернул поле shortUrl');
  }

  return data;
}

/**
 * Опционально: получение статистики по коду ссылки.
 * @param {string} code
 */
export async function getLinkStats(code) {
  const response = await fetch(`${API_BASE_URL}/stats/${encodeURIComponent(code)}`);
  if (!response.ok) {
    throw new Error(`Не удалось получить статистику (${response.status})`);
  }
  return response.json();
}
