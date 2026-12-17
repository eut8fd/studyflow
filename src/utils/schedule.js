import { addDays, diffDays, isoWeekday, minutesNow, minutesOf, parseISODate, startOfDay } from './date.js';

// Модель расписания поверх schedule.json. Все функции чистые: на вход —
// данные источника и настройки показа (scheduleConfig.js), на выход — то,
// что видит студент. Сами данные здесь не меняются и не дополняются.

export function isHiddenBy(rule, group, lesson) {
  if (rule.group !== group) return false;
  if (rule.day != null && rule.day !== lesson.day) return false;
  if (rule.subject != null && rule.subject !== lesson.subject) return false;
  if (rule.type != null && rule.type !== lesson.type) return false;
  return true;
}

// Правило без weeks скрывает занятие целиком, с weeks — только эти недели
function applyHidden(group, lessons, rules) {
  const out = [];
  for (const l of lessons) {
    let weeks = l.weeks;
    for (const r of rules) {
      if (!isHiddenBy(r, group, l)) continue;
      weeks = r.weeks ? weeks.filter((w) => !r.weeks.includes(w)) : [];
    }
    if (weeks.length === l.weeks.length) out.push(l);
    else if (weeks.length) out.push({ ...l, weeks });
  }
  return out;
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function createSchedule(raw, { workDays, hidden = [], defaultGroup }) {
  const { meta } = raw;
  const start = parseISODate(meta.semesterStart);
  const totalWeeks = meta.weeks;
  const end = meta.semesterEnd ? parseISODate(meta.semesterEnd) : addDays(start, totalWeeks * 7 - 1);
  const groups = raw.groups.filter((g) => Array.isArray(raw.lessons[g]));

  const visible = {};
  for (const g of groups) {
    const working = raw.lessons[g].filter((l) => workDays.includes(l.day));
    visible[g] = applyHidden(g, working, hidden);
  }

  const resolveGroup = (g) => (groups.includes(g) ? g : groups.includes(defaultGroup) ? defaultGroup : groups[0]);

  const weekCache = new Map();
  function weekLessons(group, week) {
    const key = `${group}|${week}`;
    if (!weekCache.has(key)) {
      const list = (visible[group] || [])
        .filter((l) => l.weeks.includes(week))
        .sort((a, b) => a.day - b.day || a.pair - b.pair);
      weekCache.set(key, list);
    }
    return weekCache.get(key);
  }

  const dayLessons = (group, week, day) => weekLessons(group, week).filter((l) => l.day === day);
  const dateOf = (week, day) => addDays(start, (week - 1) * 7 + (day - 1));

  function locate(date) {
    const d = diffDays(date, start);
    const week = Math.floor(d / 7) + 1;
    const inSemester = d >= 0 && week <= totalWeeks && diffDays(date, end) <= 0;
    return { week, day: isoWeekday(date), inSemester, before: d < 0, after: d >= 0 && !inSemester };
  }

  function lessonsOn(group, date) {
    const { week, day, inSemester } = locate(date);
    if (!inSemester || !workDays.includes(day)) return [];
    return dayLessons(group, week, day);
  }

  function lessonStatus(lesson, date, now) {
    const d = diffDays(date, now);
    if (d < 0) return 'past';
    if (d > 0) return 'upcoming';
    const m = minutesNow(now);
    if (minutesOf(lesson.end) <= m) return 'past';
    if (minutesOf(lesson.start) <= m) return 'now';
    return 'upcoming';
  }

  // Ближайшее занятие: идущее сейчас или следующее, на три недели вперёд —
  // этого хватает, чтобы перешагнуть выходные и пустые дни
  function nextLesson(group, now) {
    const today = startOfDay(now);
    const m = minutesNow(now);
    for (let i = 0; i < 21; i++) {
      const date = addDays(today, i);
      for (const l of lessonsOn(group, date)) {
        const s = minutesOf(l.start);
        const e = minutesOf(l.end);
        if (i === 0 && e <= m) continue;
        if (i === 0 && s <= m) {
          return { lesson: l, date, status: 'now', minutesLeft: e - m, progress: (m - s) / (e - s) };
        }
        return { lesson: l, date, status: 'upcoming', minutesUntil: i * 1440 + s - m };
      }
    }
    return null;
  }

  // Прогресс недели: сколько занятий уже прошло к этому моменту
  function weekProgress(group, week, now) {
    const list = weekLessons(group, week);
    let done = 0;
    for (const l of list) if (lessonStatus(l, dateOf(week, l.day), now) === 'past') done += 1;
    return { done, total: list.length, percent: list.length ? Math.round((done / list.length) * 100) : 0 };
  }

  function isPreliminary(week) {
    const p = meta.preliminary;
    return !!p && week >= p.fromWeek && week <= p.toWeek;
  }

  function subjects(group) {
    const set = new Set((visible[group] || []).map((l) => l.subject));
    return [...set].sort((a, b) => a.localeCompare(b, 'ru'));
  }

  function semesterLoad(group) {
    return Array.from({ length: totalWeeks }, (_, i) => ({
      week: i + 1,
      count: weekLessons(group, i + 1).length,
      preliminary: isPreliminary(i + 1),
    }));
  }

  // Сколько пар каждого предмета за семестр (по видимым занятиям)
  function subjectLoad(group) {
    const map = new Map();
    for (const l of visible[group] || []) map.set(l.subject, (map.get(l.subject) || 0) + l.weeks.length);
    return [...map.entries()].map(([subject, pairs]) => ({ subject, pairs })).sort((a, b) => b.pairs - a.pairs);
  }

  return {
    meta,
    groups,
    slots: raw.slots,
    types: raw.types,
    totalWeeks,
    workDays,
    start,
    end,
    hidden,
    resolveGroup,
    weekLessons,
    dayLessons,
    dateOf,
    locate,
    lessonsOn,
    lessonStatus,
    nextLesson,
    weekProgress,
    isPreliminary,
    subjects,
    semesterLoad,
    subjectLoad,
    currentWeek: (today) => clamp(locate(today).week, 1, totalWeeks),
    weekRange: (week) => ({ from: dateOf(week, workDays[0]), to: dateOf(week, workDays[workDays.length - 1]) }),
  };
}

export function shortGroup(group) {
  return group.replace(/^\d+-/, '');
}

export function roomLabel(room) {
  if (!room) return '';
  return /^\d/.test(room) ? `ауд. ${room}` : room;
}
