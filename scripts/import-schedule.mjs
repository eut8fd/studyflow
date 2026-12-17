#!/usr/bin/env node
// Перенос расписания из исходного сайта в src/data/schedule.json.
//
//   npm run import:schedule                 — скачать с сайта-источника
//   npm run import:schedule -- page.html    — взять сохранённую копию страницы
//
// Источник хранит данные прямо в странице (`const DATA = {...}`), поэтому
// скрипт ничего не угадывает: берёт группы, пары, преподавателей и недели
// как есть. Нормализация только механическая и описана ниже — чтобы один
// и тот же предмет не превращался в два разных (для цвета и статистики).
// Правки «по требованию» (например, скрытые занятия) живут отдельно,
// в src/data/scheduleConfig.js, и повторный перенос их не затирает.

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SOURCE_URL = 'https://lucent-crepe-7b6937.netlify.app/';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/schedule.json');

async function loadPage(arg) {
  // Путь к локальной копии в данные не пишем: он личный и ничего не говорит другим
  if (arg && existsSync(arg)) return { html: await readFile(arg, 'utf8'), from: `файл ${path.basename(arg)}` };
  const url = arg || SOURCE_URL;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Источник ответил ${res.status} ${res.statusText}`);
  return { html: await res.text(), from: url };
}

function extractData(html) {
  const m = /const DATA=(\{[\s\S]*?\});\s*const GR/.exec(html);
  if (!m) throw new Error('В странице не найден блок const DATA — формат источника изменился');
  return JSON.parse(m[1]);
}

function extractTypes(html) {
  const m = /const TYPES=(\[[\s\S]*?\]);/.exec(html);
  if (!m) return [];
  // [['Лекция','--lec'], ...] — одинарные кавычки, приводим к JSON
  return JSON.parse(m[1].replace(/'/g, '"')).map((t) => t[0]);
}

const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const fromRuDate = (s) => {
  const [d, m, y] = s.split('.').map(Number);
  return iso(y, m, d);
};

function extractMeta(html) {
  const sub = (/<div class="sub">([\s\S]*?)<\/div>/.exec(html) || [])[1] || '';
  const title = ((/<h1>([\s\S]*?)<\/h1>/.exec(html) || [])[1] || '').trim();
  const start = /START=new Date\((\d{4}),(\d{1,2}),(\d{1,2})\)/.exec(html);
  const weeks = /WEEKS=(\d+)/.exec(html);
  if (!start || !weeks) throw new Error('Не найдены начало семестра или число недель');

  // Месяц в new Date() считается с нуля
  const semesterStart = iso(+start[1], +start[2] + 1, +start[3]);
  const range = /\((\d{2}\.\d{2}\.\d{4})\s*[–-]\s*(\d{2}\.\d{2}\.\d{4})\)/.exec(sub);
  const prelim = /недели\s+(\d+)[–-](\d+):\s*предварительный вариант(?:\s*\(с\s*(\d{2})\.(\d{2})\))?/i.exec(sub);

  let preliminary = null;
  if (prelim) {
    preliminary = {
      fromWeek: +prelim[1],
      toWeek: +prelim[2],
      note: prelim[0],
    };
    if (prelim[3]) {
      // Год у даты «с 02.11» не указан — берём год начала семестра
      preliminary.since = iso(+start[1], +prelim[4], +prelim[3]);
    }
  }

  const college = (/^([^·]+?)\s*·/.exec(sub) || [])[1] || '';
  return {
    title,
    college: college.trim(),
    course: +((/(\d+)\s*курс/.exec(title) || [])[1] || 0) || null,
    semester: +((/(\d+)\s*семестр/.exec(sub) || [])[1] || 0) || null,
    semesterStart,
    semesterEnd: range ? fromRuDate(range[2]) : null,
    weeks: +weeks[1],
    preliminary,
    sourceNote: sub.replace(/\s+/g, ' ').trim(),
  };
}

// --- нормализация --------------------------------------------------------

// У СРОП источник пишет предмет в поле аудитории: «Физика 1 курс · 804».
const SROP_ROOM = /^(.+?)\s+\d+\s*курс\s*·\s*(.+)$/;
// У менторских занятий имя ментора иногда дублируется в названии:
// «Диджитал-маркетинг (Сергей)» и «Диджитал-маркетинг» — один предмет.
const MENTOR_SUFFIX = /\s*\([^)]*\)\s*$/;

function normalize(group, x) {
  let subject = x.s.trim();
  let room = x.r.trim();
  let teacher = x.tc.trim();
  const type = x.ty.trim();

  const srop = SROP_ROOM.exec(room);
  if (srop && (subject === 'СРОП' || type === 'СРОП')) {
    if (subject === 'СРОП') subject = srop[1].trim();
    room = srop[2].trim();
  }
  if (type === 'Ментор') {
    subject = subject.replace(MENTOR_SUFFIX, '');
    teacher = teacher.replace(/\s*\(ментор\)\s*$/i, '');
  }
  if (room && !/^\d/.test(room)) room = room[0].toUpperCase() + room.slice(1);

  const [start, end] = x.t.trim().split(/\s+/);
  const weeks = [...new Set(x.w)].sort((a, b) => a - b);
  return {
    id: `${group}:${x.d + 1}:${x.p}:${weeks[0]}`,
    day: x.d + 1, // 1 — понедельник … 6 — суббота
    pair: x.p,
    start,
    end,
    subject,
    type,
    room,
    teacher,
    weeks,
    with: x.tg ? x.tg.split(',').map((s) => s.trim()).filter(Boolean) : [],
  };
}

// Одно занятие — одна строка: файл остаётся читаемым и удобным для ручной
// правки и просмотра изменений после повторного переноса.
function format(out) {
  const { lessons, ...head } = out;
  const body = JSON.stringify(head, null, 2).replace(/\n}$/, '');
  const groups = Object.entries(lessons).map(
    ([g, list]) => `    ${JSON.stringify(g)}: [\n${list.map((l) => '      ' + JSON.stringify(l)).join(',\n')}\n    ]`,
  );
  return `${body},\n  "lessons": {\n${groups.join(',\n')}\n  }\n}\n`;
}

async function main() {
  const { html, from } = await loadPage(process.argv[2]);
  const data = extractData(html);
  const meta = extractMeta(html);
  const types = extractTypes(html);

  const lessons = {};
  const slots = new Map();
  const ids = new Set();
  for (const [group, list] of Object.entries(data)) {
    lessons[group] = list
      .map((x) => normalize(group, x))
      .sort((a, b) => a.day - b.day || a.pair - b.pair || a.weeks[0] - b.weeks[0]);
    for (const l of lessons[group]) {
      if (ids.has(l.id)) throw new Error(`Повтор занятия ${l.id}: в источнике пересекаются недели`);
      ids.add(l.id);
      const prev = slots.get(l.pair);
      if (prev && (prev.start !== l.start || prev.end !== l.end)) {
        throw new Error(`У пары ${l.pair} разное время: ${prev.start}–${prev.end} и ${l.start}–${l.end}`);
      }
      slots.set(l.pair, { pair: l.pair, start: l.start, end: l.end });
    }
  }

  const out = {
    meta: { ...meta, source: SOURCE_URL, importedFrom: from, importedAt: new Date().toISOString().slice(0, 10) },
    types,
    slots: [...slots.values()].sort((a, b) => a.pair - b.pair),
    groups: Object.keys(lessons),
    lessons,
  };
  await writeFile(OUT, format(out), 'utf8');
  const total = Object.values(lessons).reduce((s, l) => s + l.length, 0);
  console.log(`Готово: ${out.groups.length} групп, ${total} записей, ${meta.weeks} недель → ${path.relative(process.cwd(), OUT)}`);
}

main().catch((e) => {
  console.error('Перенос не удался:', e.message);
  process.exit(1);
});
