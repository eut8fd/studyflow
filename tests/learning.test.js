import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  allLessons,
  cleanQuestion,
  locateLesson,
  normalizeContent,
  parseContent,
  safeUrl,
  sameCourses,
  serializeContent,
  validateLesson,
  videoEmbed,
} from '../src/utils/content.js';
import { EMPTY_PROGRESS, continuePoint, courseProgress, gradeQuiz, learningTotals, normalizeProgress } from '../src/utils/learning.js';
import { linkTarget, parseMarkdown, parseInline, plainText } from '../src/utils/markdown.js';
import { buildBackup, parseBackup } from '../src/utils/backup.js';
import { echoContent, looksLikeKey, maskKey, normalizeAiState } from '../src/utils/ai.js';

// Файл курсов на сайте меняет преподаватель, поэтому про него проверяется
// только то, что он читается целиком: битый файл не должен попасть на сайт
const published = parseContent(readFileSync(new URL('../public/content/courses.json', import.meta.url), 'utf8'));

describe('файл курсов на сайте', () => {
  it('читается и не меняется при повторной нормализации', () => {
    const again = normalizeContent(JSON.parse(serializeContent(published)));
    expect(sameCourses(again, published)).toBe(true);
  });

  it('у тестов верный номер ответа, у заданий — существующий урок', () => {
    for (const c of published.courses) {
      const ids = new Set(allLessons(c).map((l) => l.id));
      for (const l of allLessons(c)) {
        for (const q of l.quiz) expect(q.answer).toBeLessThan(q.options.length);
      }
      for (const a of c.assignments) expect(a.lessonId === '' || ids.has(a.lessonId)).toBe(true);
    }
  });
});

// Свой небольшой курс для проверки логики — не зависит от материалов на сайте
const sample = normalizeContent({
  courses: [
    {
      id: 'c1',
      title: 'Курс',
      subject: 'Математика',
      modules: [
        {
          id: 'm1',
          title: 'Модуль',
          lessons: [
            { id: 'l1', title: 'Урок 1', quiz: [{ q: 'В1', options: ['а', 'б'], answer: 0 }, { q: 'В2', options: ['а', 'б'], answer: 1 }, { q: 'В3', options: ['а', 'б'], answer: 1 }] },
            { id: 'x1', title: 'Дополнительно', kind: 'extra' },
            { id: 'l2', title: 'Урок 2' },
          ],
        },
        { id: 'm2', title: 'Модуль 2', lessons: [{ id: 'l3', title: 'Урок 3' }] },
      ],
      assignments: [{ id: 'a1', title: 'Задание', lessonId: 'l2', hints: ['п1'] }],
    },
  ],
});

describe('нормализация материалов', () => {
  it('отбрасывает битое, оставляет остальное', () => {
    const c = normalizeContent({
      courses: [
        { title: '' },
        {
          id: 'ok',
          title: '  Курс  ',
          subject: 'Математика',
          modules: [
            {
              title: 'М',
              lessons: [
                { id: 'a', title: 'Урок', body: ['строка 1', 'строка 2'], video: 'javascript:alert(1)', links: [{ title: 'x', url: 'ftp://x' }, { url: 'https://example.com' }] },
                { title: '' },
                { id: 'a', title: 'Дубль id' },
              ],
            },
          ],
          assignments: [{ title: 'З', lessonId: 'нет-такого', due: '31.12.2026', hints: ['', 'п1'] }],
        },
      ],
    });
    expect(c.courses).toHaveLength(1);
    const course = c.courses[0];
    expect(course.title).toBe('Курс');
    const lessons = allLessons(course);
    expect(lessons).toHaveLength(2);
    expect(lessons[0].body).toBe('строка 1\nстрока 2');
    expect(lessons[0].video).toBe('');
    expect(lessons[0].links).toEqual([{ title: 'https://example.com/', url: 'https://example.com/' }]);
    expect(lessons[1].id).not.toBe('a');
    expect(course.assignments[0]).toMatchObject({ lessonId: '', due: '', hints: ['п1'] });
  });

  it('отвергает чужой формат и битый JSON понятной ошибкой', () => {
    expect(() => parseContent('{')).toThrow();
    expect(() => normalizeContent({ format: 'другое', courses: [] })).toThrow(/другого приложения/);
    expect(() => normalizeContent({ nothing: true })).toThrow(/нет списка курсов/);
  });

  it('safeUrl пропускает только http(s)', () => {
    expect(safeUrl('https://ru.wikipedia.org/wiki/Тест')).toMatch(/^https:\/\/ru\.wikipedia\.org\//);
    expect(safeUrl('javascript:alert(1)')).toBe('');
    expect(safeUrl('data:text/html,x')).toBe('');
    expect(safeUrl('просто текст')).toBe('');
  });

  it('видео YouTube и Vimeo встраиваются, остальное — ссылкой', () => {
    expect(videoEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toMatchObject({ kind: 'youtube', src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' });
    expect(videoEmbed('https://youtu.be/dQw4w9WgXcQ?t=10').kind).toBe('youtube');
    expect(videoEmbed('https://vimeo.com/123456789')).toMatchObject({ kind: 'vimeo' });
    expect(videoEmbed('https://example.com/video.mp4')).toMatchObject({ kind: 'link', src: null });
    expect(videoEmbed('javascript:alert(1)')).toBeNull();
  });

  it('редактор: проверка урока и очистка вопроса', () => {
    const lesson = { title: '', video: 'не ссылка', links: [{ title: 'x', url: 'ftp://x' }], quiz: [{ q: 'Вопрос', options: ['а', ''], answer: 1, explain: '' }] };
    const e = validateLesson(lesson);
    expect(Object.keys(e).sort()).toEqual(['link-0', 'q-0', 'title', 'video']);
    expect(cleanQuestion({ id: 'q', q: ' В ', options: ['', 'а', ' б '], answer: 2, explain: ' ' })).toEqual({ id: 'q', q: 'В', options: ['а', 'б'], answer: 1, explain: '' });
  });
});

describe('прогресс студента', () => {
  const course = sample.courses[0];
  const main = allLessons(course).filter((l) => l.kind === 'lesson');

  it('считается по основным урокам, «продолжить» ведёт к следующему', () => {
    const progress = normalizeProgress({
      lessons: { [`${course.id}/${main[0].id}`]: { done: true, quiz: { score: 2, total: 3 } } },
      last: { course: course.id, lesson: main[0].id },
    });
    const p = courseProgress(course, progress);
    expect(p).toMatchObject({ done: 1, total: 3, started: true, completed: false, quizAvg: 67 });
    expect(p.next.id).toBe('l2');
    expect(continuePoint(sample, progress).lesson.id).toBe('l2');
    expect(learningTotals(sample, progress)).toMatchObject({ lessons: 3, done: 1, started: 1, quizzes: 1 });
  });

  it('мусор в хранилище не ломает прогресс', () => {
    expect(normalizeProgress(null)).toEqual(EMPTY_PROGRESS);
    const p = normalizeProgress({ lessons: { 'плохой ключ': { done: true }, 'c/l': { done: 'да', quiz: { score: 5, total: 3 } } }, hints: { 'c/a': -1 }, last: 'x' });
    expect(p.lessons).toEqual({ 'c/l': { done: false, at: null } });
    expect(p.hints).toEqual({});
    expect(p.last).toBeNull();
  });

  it('проверка теста', () => {
    const quiz = [{ answer: 0 }, { answer: 2 }, { answer: 1 }];
    expect(gradeQuiz(quiz, [0, 2, null])).toMatchObject({ score: 2, total: 3, percent: 67 });
    expect(gradeQuiz(quiz, [0, 2, null]).results[2]).toEqual({ ok: false, chosen: null });
  });

  it('урок: соседи только того же вида', () => {
    // Дополнительная тема между уроками 1 и 2 не встаёт в «назад / дальше»
    const loc = locateLesson(course, 'l2');
    expect(loc.prev.id).toBe('l1');
    expect(loc.next.id).toBe('l3');
    expect(loc).toMatchObject({ index: 1, count: 3 });
    expect(locateLesson(course, 'x1')).toMatchObject({ prev: null, next: null, count: 1 });
  });

  it('резервная копия переносит прогресс, но не ключ ИИ', () => {
    const learning = normalizeProgress({ lessons: { 'c/l': { done: true } } });
    const file = JSON.stringify(buildBackup({ settings: { name: 'А' }, tasks: [], notifications: { read: [] }, learning }));
    expect(file).not.toMatch(/apiKey|sk-ant/);
    const parsed = parseBackup(file, { groups: ['26-DCPS-02'] });
    expect(parsed.learning.lessons['c/l'].done).toBe(true);
    // Старые копии без прогресса читаются как раньше
    expect(parseBackup(JSON.stringify({ tasks: [] })).learning).toBeNull();
    // Копия только с прогрессом — тоже допустима
    expect(parseBackup(JSON.stringify({ learning })).learning).not.toBeNull();
  });
});

describe('текст уроков', () => {
  it('заголовки, списки, код и цитаты', () => {
    const blocks = parseMarkdown('## Тема\n\nАбзац **жирный**\n\n- раз\n- два\n\n```python\nx = 1\n```\n\n> важно');
    expect(blocks.map((b) => b.type)).toEqual(['heading', 'paragraph', 'list', 'code', 'quote']);
    expect(blocks[3]).toMatchObject({ lang: 'python', text: 'x = 1' });
    expect(blocks[2].items).toHaveLength(2);
  });

  it('ссылки: внешние, внутренние и опасные', () => {
    const links = (s) => parseInline(s).filter((n) => n.t === 'link').map((n) => n.href);
    expect(links('[a](https://example.com)')).toEqual(['https://example.com']);
    expect(links('[урок](#/lesson?id=1)')).toEqual(['#/lesson?id=1']);
    // Небезопасная ссылка не становится ссылкой: при выводе адрес проверяется
    expect(linkTarget('javascript:alert(1)')).toBeNull();
    expect(linkTarget('data:text/html,x')).toBeNull();
    expect(linkTarget('#/lesson?course=c&id=l')).toEqual({ href: '#/lesson?course=c&id=l', internal: true });
    expect(linkTarget('https://example.com')).toEqual({ href: 'https://example.com/', internal: false });
  });

  it('plainText убирает разметку и обрезает', () => {
    expect(plainText('**Жирный** и `код`')).toBe('Жирный и код');
    expect(plainText('a'.repeat(50), 10).length).toBeLessThanOrEqual(11);
  });
});

describe('ключ ИИ и история', () => {
  it('ключ проверяется и маскируется', () => {
    const key = `sk-ant-api03-${'a'.repeat(40)}`;
    expect(looksLikeKey(key)).toBe(true);
    expect(looksLikeKey('просто текст')).toBe(false);
    expect(maskKey(key)).toMatch(/^sk-ant-api…aaaa$/);
    expect(normalizeAiState({ apiKey: 'коротко' }).apiKey).toBe('');
  });

  it('ответ возвращается в историю как пришёл, без блоков до переключения модели', () => {
    const plain = [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'ok' }];
    expect(echoContent(plain)).toBe(plain);
    const fb = [{ type: 'thinking', thinking: '' }, { type: 'fallback' }, { type: 'thinking', thinking: '' }, { type: 'text', text: 'ok' }];
    expect(echoContent(fb).map((b) => b.type)).toEqual(['fallback', 'thinking', 'text']);
  });
});
