import { describe, expect, it } from 'vitest';
import raw from '../src/data/schedule.json';
import { DEFAULT_GROUP, HIDDEN_LESSONS, WORK_DAYS } from '../src/data/scheduleConfig.js';
import { createSchedule } from '../src/utils/schedule.js';
import { parseISODate } from '../src/utils/date.js';

const schedule = createSchedule(raw, { workDays: WORK_DAYS, hidden: HIDDEN_LESSONS, defaultGroup: DEFAULT_GROUP });
const d = (s) => parseISODate(s);

describe('данные источника', () => {
  it('пять групп, 18 недель, семестр с 31.08.2026', () => {
    expect(raw.groups).toEqual(['26-DCPS-01', '26-DCPS-02', '26-DCPS-03', '26-DCPS-04', '26-DCPS-05']);
    expect(raw.meta.weeks).toBe(18);
    expect(raw.meta.semesterStart).toBe('2026-08-31');
  });

  it('у каждого занятия есть время, предмет и недели в пределах семестра', () => {
    for (const g of raw.groups) {
      for (const l of raw.lessons[g]) {
        expect(l.start).toMatch(/^\d{2}:\d{2}$/);
        expect(l.end).toMatch(/^\d{2}:\d{2}$/);
        expect(l.subject.length).toBeGreaterThan(1);
        expect(l.weeks.every((w) => w >= 1 && w <= 18)).toBe(true);
      }
    }
  });

  it('в одной группе нет двух занятий в одну пару одной недели', () => {
    for (const g of raw.groups) {
      const seen = new Set();
      for (const l of raw.lessons[g]) {
        for (const w of l.weeks) {
          const k = `${w}:${l.day}:${l.pair}`;
          expect(seen.has(k)).toBe(false);
          seen.add(k);
        }
      }
    }
  });

  it('недели 10–18 отмечены в источнике как предварительные', () => {
    expect(raw.meta.preliminary).toMatchObject({ fromWeek: 10, toWeek: 18 });
    expect(schedule.isPreliminary(9)).toBe(false);
    expect(schedule.isPreliminary(10)).toBe(true);
    expect(schedule.isPreliminary(18)).toBe(true);
  });
});

describe('показ расписания', () => {
  it('группа по умолчанию — 26-DCPS-02, неизвестная группа заменяется ею', () => {
    expect(DEFAULT_GROUP).toBe('26-DCPS-02');
    expect(schedule.resolveGroup('нет такой')).toBe('26-DCPS-02');
  });

  it('суббота и воскресенье не показываются', () => {
    expect(raw.lessons['26-DCPS-02'].some((l) => l.day === 6)).toBe(true); // в источнике есть
    for (const g of schedule.groups) {
      for (let w = 1; w <= 18; w++) {
        expect(schedule.weekLessons(g, w).every((l) => l.day >= 1 && l.day <= 5)).toBe(true);
      }
    }
    expect(schedule.lessonsOn('26-DCPS-02', d('2026-10-03'))).toEqual([]); // суббота
  });

  it('физика в четверг для DCPS-02 скрыта во всех неделях, в другие дни остаётся', () => {
    const inSource = raw.lessons['26-DCPS-02'].filter((l) => l.day === 4 && l.subject === 'Физика');
    expect(inSource.length).toBeGreaterThan(0);
    for (let w = 1; w <= 18; w++) {
      const list = schedule.weekLessons('26-DCPS-02', w);
      expect(list.some((l) => l.day === 4 && l.subject === 'Физика')).toBe(false);
    }
    expect(schedule.weekLessons('26-DCPS-02', 5).some((l) => l.subject === 'Физика' && l.day !== 4)).toBe(true);
    // У других групп физика в четверг не трогается
    const other = raw.groups.filter((g) => g !== '26-DCPS-02').some((g) => raw.lessons[g].some((l) => l.day === 4 && l.subject === 'Физика'));
    if (other) {
      const shown = raw.groups.filter((g) => g !== '26-DCPS-02').some((g) => [...Array(18).keys()].some((i) => schedule.weekLessons(g, i + 1).some((l) => l.day === 4 && l.subject === 'Физика')));
      expect(shown).toBe(true);
    }
  });

  it('неделя 11 у DCPS-02 совпадает с источником (без субботы и физики в четверг)', () => {
    const expected = raw.lessons['26-DCPS-02'].filter((l) => l.weeks.includes(11) && l.day <= 5 && !(l.day === 4 && l.subject === 'Физика'));
    const got = schedule.weekLessons('26-DCPS-02', 11);
    expect(got.map((l) => l.id).sort()).toEqual(expected.map((l) => l.id).sort());
    expect(got.length).toBe(21);
  });
});

describe('учебные недели и даты', () => {
  it('дата → неделя и день', () => {
    expect(schedule.locate(d('2026-08-31'))).toMatchObject({ week: 1, day: 1, inSemester: true });
    expect(schedule.locate(d('2026-11-02'))).toMatchObject({ week: 10, day: 1, inSemester: true });
    expect(schedule.locate(d('2026-12-15'))).toMatchObject({ week: 16, day: 2, inSemester: true });
    expect(schedule.locate(d('2027-01-01'))).toMatchObject({ week: 18, day: 5, inSemester: true });
    expect(schedule.locate(d('2026-08-30')).before).toBe(true);
    expect(schedule.locate(d('2027-01-04')).after).toBe(true);
  });

  it('текущая неделя ограничена 1…18', () => {
    expect(schedule.currentWeek(d('2026-07-01'))).toBe(1);
    expect(schedule.currentWeek(d('2026-12-15'))).toBe(16);
    expect(schedule.currentWeek(d('2027-03-01'))).toBe(18);
  });

  it('неделя → даты понедельника и пятницы', () => {
    const r = schedule.weekRange(11);
    expect(r.from.toDateString()).toBe(d('2026-11-09').toDateString());
    expect(r.to.toDateString()).toBe(d('2026-11-13').toDateString());
  });

  it('ближайшее занятие: идущее сейчас и следующее', () => {
    const tue = schedule.lessonsOn('26-DCPS-02', d('2026-12-15'));
    expect(tue.length).toBeGreaterThan(0);
    const first = tue[0];
    const [h, m] = first.start.split(':').map(Number);
    const during = new Date(2026, 11, 15, h, m + 10);
    expect(schedule.nextLesson('26-DCPS-02', during)).toMatchObject({ status: 'now' });
    const before = new Date(2026, 11, 15, 6, 0);
    expect(schedule.nextLesson('26-DCPS-02', before)).toMatchObject({ status: 'upcoming', lesson: { id: first.id } });
    // Вечер пятницы → понедельник
    const fri = new Date(2026, 11, 18, 23, 0);
    const n = schedule.nextLesson('26-DCPS-02', fri);
    expect(n.date.toDateString()).toBe(d('2026-12-21').toDateString());
    // После семестра занятий нет
    expect(schedule.nextLesson('26-DCPS-02', new Date(2027, 1, 1))).toBeNull();
  });
});
