import { diffDays, formatDayMonth, formatDuration, parseISODate, startOfDay, toISODate } from './date.js';
import { roomLabel } from './schedule.js';

const ORDER = { danger: 0, warning: 1, accent: 2, info: 3 };

// Уведомления не хранятся — они вычисляются из заданий и расписания на
// текущий момент. Хранится только список прочитанных id. В id входит срок
// задания: перенесли срок — напоминание о новом сроке снова непрочитанное.
export function buildNotifications({ tasks, schedule, group, now }) {
  const today = startOfDay(now);
  const list = [];

  for (const t of tasks) {
    if (t.done) continue;
    const diff = diffDays(parseISODate(t.due), today);
    const base = { route: 'homework', taskId: t.id };
    if (diff < 0) {
      list.push({ ...base, id: `overdue:${t.id}:${t.due}`, kind: 'danger', title: 'Срок задания прошёл', text: `«${t.title}» — нужно было сдать ${formatDayMonth(parseISODate(t.due))}` });
    } else if (diff === 0) {
      list.push({ ...base, id: `today:${t.id}:${t.due}`, kind: 'warning', title: 'Сдать сегодня', text: `«${t.title}» · ${t.subject}` });
    } else if (diff === 1) {
      list.push({ ...base, id: `tomorrow:${t.id}:${t.due}`, kind: 'info', title: 'Сдать завтра', text: `«${t.title}» · ${t.subject}` });
    }
  }

  if (schedule && group) {
    const next = schedule.nextLesson(group, now);
    if (next) {
      const l = next.lesson;
      const key = `${l.id}:${toISODate(next.date)}`;
      const where = [roomLabel(l.room), `${l.start}–${l.end}`].filter(Boolean).join(' · ');
      if (next.status === 'now') {
        list.push({ id: `now:${key}`, kind: 'accent', title: 'Идёт занятие', text: `${l.subject} · ${where}`, route: 'schedule' });
      } else if (next.minutesUntil <= 60) {
        list.push({ id: `soon:${key}`, kind: 'accent', title: `Занятие через ${formatDuration(next.minutesUntil)}`, text: `${l.subject} · ${where}`, route: 'schedule' });
      }
    }
    const loc = schedule.locate(today);
    if (loc.inSemester && schedule.isPreliminary(loc.week)) {
      list.push({
        id: `prelim:w${loc.week}`,
        kind: 'info',
        title: 'Предварительное расписание',
        text: `Неделя ${loc.week} в источнике отмечена как предварительная — расписание может измениться`,
        route: 'schedule',
      });
    }
  }

  return list.sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
}
