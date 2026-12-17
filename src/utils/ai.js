import { plainText } from './markdown.js';

// ИИ-помощник работает без своего сервера: браузер обращается к Claude API
// напрямую с ключом, который человек вставил сам. Поэтому ключ хранится
// только в этом браузере, не попадает в резервную копию и никуда, кроме
// api.anthropic.com, не отправляется.

export const AI_MODEL = 'claude-opus-5-5';
export const KEY_PAGE = 'https://platform.claude.com/keys/api-keys';
export const MAX_QUESTION = 4000;

export function normalizeAiState(raw) {
  const key = raw && typeof raw.apiKey === 'string' ? raw.apiKey.trim() : '';
  return { apiKey: /^[\x21-\x7e]{20,300}$/.test(key) ? key : '' };
}

export function maskKey(key) {
  return key ? `${key.slice(0, 10)}…${key.slice(-4)}` : '';
}

export function looksLikeKey(key) {
  return /^sk-ant-[\w-]{20,}$/.test(key.trim());
}

const RULES = `Ты — ИИ-помощник по учёбе в StudyFlow College, личном кабинете студентов колледжа (1 курс). Твоя задача — помочь студенту понять материал, а не сделать работу за него.

Как отвечать:
- Пиши на языке вопроса (обычно русский; если студент пишет по-казахски или по-английски — отвечай так же).
- Объясняй простыми словами, от простого к сложному, с короткими примерами из жизни. Термины поясняй при первом упоминании.
- Будь кратким: обычно 3–8 коротких абзацев или список шагов. Если тема большая — дай основное и предложи, что разобрать дальше.
- Если вопрос про задание или тест, не выдавай готовое решение или ответ сразу. Сначала дай наводящий вопрос или подсказку, разбей задачу на шаги и предложи студенту сделать первый шаг. Полное решение показывай, только если студент уже попробовал сам и просит проверить или разобрать ошибку.
- Если студент прислал своё решение — проверь его, укажи, что верно, где ошибка и почему.
- Не выдумывай факты, даты, формулы и источники. Если не уверен — так и скажи и посоветуй уточнить у преподавателя.
- Можно предложить мини-проверку: 2–3 вопроса для самопроверки по теме.

Оформление: Markdown — короткие заголовки ###, списки, **жирный** для главного, \`код\` и блоки кода для программ. Формулы пиши обычным текстом (x², √x, a/b, ≤), без LaTeX. Таблицы не используй — они не отображаются.`;

// Системная подсказка собирается один раз в начале диалога и дальше не
// меняется: история для модели только дописывается
export function buildSystemPrompt({ group, context }) {
  const parts = [RULES];
  if (group) parts.push(`Группа студента: ${group}.`);
  if (context?.kind === 'lesson') {
    parts.push(
      [
        'Студент сейчас изучает урок и задаёт вопросы по нему. Опирайся на материал урока, но можешь объяснять шире.',
        `Курс: ${context.courseTitle} (предмет: ${context.subject}).`,
        `Урок: ${context.title}.`,
        context.summary ? `Кратко: ${context.summary}` : '',
        context.body ? `Текст урока (Markdown):\n<lesson>\n${context.body}\n</lesson>` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    );
  } else if (context?.kind === 'assignment') {
    parts.push(
      [
        'Студент работает над заданием преподавателя. Помогай подсказками и вопросами, не решай задание целиком за него.',
        `Курс: ${context.courseTitle} (предмет: ${context.subject}).`,
        `Задание: ${context.title}.`,
        context.description ? `Условие:\n<task>\n${context.description}\n</task>` : '',
        context.hints?.length ? `Подсказки преподавателя (давай их по одной, по мере необходимости):\n${context.hints.map((h, i) => `${i + 1}. ${h}`).join('\n')}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    );
  } else if (context?.kind === 'course') {
    parts.push(`Студент задаёт вопросы по курсу «${context.courseTitle}» (предмет: ${context.subject}). Темы курса: ${context.topics}.`);
  }
  return parts.join('\n\n');
}

// Контекст для диалога по уроку, заданию или курсу
export function lessonContext(course, lesson) {
  return { kind: 'lesson', courseId: course.id, id: lesson.id, courseTitle: course.title, subject: course.subject, title: lesson.title, summary: lesson.summary, body: lesson.body };
}
export function assignmentContext(course, a) {
  return { kind: 'assignment', courseId: course.id, id: a.id, courseTitle: course.title, subject: course.subject, title: a.title, description: a.description, hints: a.hints };
}
export function courseContext(course, lessons) {
  return { kind: 'course', courseId: course.id, id: course.id, courseTitle: course.title, subject: course.subject, title: course.title, topics: lessons.map((l) => l.title).join('; ') || plainText(course.description, 300) };
}

export const contextLabel = (c) => (c ? (c.kind === 'lesson' ? `Урок: ${c.title}` : c.kind === 'assignment' ? `Задание: ${c.title}` : `Курс: ${c.title}`) : '');

// После переключения на запасную модель часть блоков до точки переключения
// не возвращается в историю (так требует API); всё остальное — как пришло
export function echoContent(content) {
  const last = content.map((b) => b.type).lastIndexOf('fallback');
  if (last < 0) return content;
  return content.filter((b, i) => i >= last || !['thinking', 'redacted_thinking', 'tool_use'].includes(b.type));
}

export const replyText = (content) =>
  content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');

// Запрос к Claude с потоковым ответом. SDK грузится только когда помощник
// действительно нужен — остальное приложение от него не тяжелеет.
export async function startReply({ apiKey, system, messages }) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
  const stream = client.beta.messages.stream({
    model: AI_MODEL,
    max_tokens: 64000,
    // Если модель откажется отвечать из-за правил безопасности, сервер сам
    // повторит запрос на рекомендованной запасной модели
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium' },
    cache_control: { type: 'ephemeral' },
    system,
    messages,
  });
  return { stream, Anthropic };
}

// Понятное человеку объяснение ошибки API
export function describeError(e, Anthropic) {
  if (!Anthropic) return { text: e?.message || 'Не удалось связаться с помощником' };
  if (e instanceof Anthropic.APIUserAbortError) return { stopped: true, text: 'Ответ остановлен' };
  if (e instanceof Anthropic.AuthenticationError) return { key: true, text: 'Ключ API не подошёл: проверьте, что он скопирован целиком и не удалён в консоли Anthropic.' };
  if (e instanceof Anthropic.PermissionDeniedError) return { key: true, text: 'У этого ключа нет доступа к модели. Проверьте настройки ключа в консоли Anthropic.' };
  if (e instanceof Anthropic.PaymentRequiredError) return { text: 'На счёте API закончились средства. Пополните баланс в консоли Anthropic.' };
  if (e instanceof Anthropic.RateLimitError) return { retry: true, text: 'Слишком много запросов. Подождите минуту и попробуйте снова.' };
  if (e instanceof Anthropic.BadRequestError) {
    const low = /credit balance/i.test(e.message || '');
    return { text: low ? 'На счёте API закончились средства. Пополните баланс в консоли Anthropic.' : `Запрос отклонён: ${e.error?.error?.message || e.message}` };
  }
  if (e instanceof Anthropic.InternalServerError) return { retry: true, text: 'Сервис ИИ сейчас перегружен или недоступен. Попробуйте чуть позже.' };
  if (e instanceof Anthropic.APIConnectionError) return { retry: true, text: 'Нет связи с сервером Anthropic. Проверьте интернет и попробуйте снова.' };
  if (e instanceof Anthropic.APIError) return { retry: true, text: `Ошибка API${e.status ? ` (${e.status})` : ''}: ${e.message}` };
  return { retry: true, text: e?.message || 'Неизвестная ошибка' };
}
