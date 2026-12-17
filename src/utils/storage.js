// Обёртка над localStorage. В приватном режиме Safari и при переполнении
// хранилища запись бросает исключение — приложение не должно от этого падать,
// а человек должен узнать, что данные не сохранились.

export const KEYS = {
  settings: 'studyflow.settings.v1',
  tasks: 'studyflow.tasks.v1',
  notifications: 'studyflow.notifications.v1',
  learning: 'studyflow.learning.v1', // прогресс по курсам и тестам
  teacher: 'studyflow.teacher.v1', // черновик материалов преподавателя
  ai: 'studyflow.ai.v1', // ключ API помощника: в резервную копию не попадает
};

export function readRaw(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Возвращает null при успехе или текст ошибки
export function writeRaw(key, text) {
  try {
    window.localStorage.setItem(key, text);
    return null;
  } catch (e) {
    if (e && (e.name === 'QuotaExceededError' || e.code === 22)) return 'В браузере закончилось место для данных';
    return 'Браузер запретил сохранять данные (приватный режим?)';
  }
}

export function clearAppData() {
  try {
    Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
    return null;
  } catch {
    return 'Не удалось очистить хранилище браузера';
  }
}
