import { describe, expect, it } from 'vitest';
import { parseISODate } from '../src/utils/date.js';
import { computeStats, countByFilter, filterTasks, normalizeTask, sortTasks, taskStatus, validateTask } from '../src/utils/tasks.js';
import { mergeTasks, parseBackup } from '../src/utils/backup.js';
import { normalizeSettings } from '../src/utils/settings.js';

const today = parseISODate('2026-12-15');
const t = (over) => normalizeTask({ id: Math.random().toString(36), title: 'Задание', subject: 'Математика', due: '2026-12-20', priority: 'medium', ...over });

describe('задания', () => {
  it('статус: просрочено, активно, выполнено', () => {
    expect(taskStatus(t({ due: '2026-12-14' }), today)).toBe('overdue');
    expect(taskStatus(t({ due: '2026-12-15' }), today)).toBe('active');
    expect(taskStatus(t({ due: '2026-12-01', done: true }), today)).toBe('done');
  });

  it('проверка формы', () => {
    expect(validateTask({ title: ' ', subject: '', due: '', priority: 'x' })).toMatchObject({
      title: expect.any(String),
      subject: expect.any(String),
      due: expect.any(String),
      priority: expect.any(String),
    });
    expect(validateTask({ title: 'Эссе', subject: 'Химия', due: '2026-12-20', priority: 'high' })).toEqual({});
    expect(validateTask({ title: 'Эссе', subject: 'Химия', due: '2026-02-30', priority: 'high' }).due).toBeTruthy();
  });

  it('фильтры и поиск', () => {
    const list = [t({ title: 'Реферат', due: '2026-12-10' }), t({ title: 'Задачи', subject: 'Физика' }), t({ title: 'Лаба', done: true })];
    expect(filterTasks(list, { filter: 'overdue' }, today).map((x) => x.title)).toEqual(['Реферат']);
    expect(filterTasks(list, { filter: 'active' }, today).map((x) => x.title)).toEqual(['Задачи']);
    expect(filterTasks(list, { filter: 'done' }, today).map((x) => x.title)).toEqual(['Лаба']);
    expect(filterTasks(list, { query: 'физ' }, today).map((x) => x.title)).toEqual(['Задачи']);
    expect(countByFilter(list, today)).toEqual({ all: 3, active: 1, done: 1, overdue: 1 });
  });

  it('сортировка: просроченные сверху, выполненные внизу', () => {
    const list = [t({ title: 'B', done: true, due: '2026-12-01' }), t({ title: 'C', due: '2026-12-30' }), t({ title: 'A', due: '2026-12-01' })];
    expect(sortTasks(list, 'due', today).map((x) => x.title)).toEqual(['A', 'C', 'B']);
  });

  it('статистика по предметам и неделям', () => {
    const list = [
      t({ subject: 'Химия', done: true, completedAt: new Date(2026, 11, 14, 12).toISOString() }),
      t({ subject: 'Химия' }),
      t({ subject: 'Физика', due: '2026-12-01' }),
    ];
    const s = computeStats(list, today);
    expect(s.counts).toEqual({ all: 3, active: 1, done: 1, overdue: 1 });
    expect(s.percent).toBe(33);
    expect(s.bySubject.find((x) => x.subject === 'Химия')).toMatchObject({ total: 2, done: 1 });
    expect(s.weekly.at(-1).count).toBe(1);
  });

  it('битые записи отбрасываются', () => {
    expect(normalizeTask({ title: '', due: '2026-12-01' })).toBeNull();
    expect(normalizeTask({ title: 'x', due: 'вчера' })).toBeNull();
    expect(normalizeTask(null)).toBeNull();
    expect(normalizeTask({ title: 'x', due: '2026-12-01', priority: '???' }).priority).toBe('medium');
  });
});

describe('импорт и экспорт', () => {
  it('разбирает резервную копию и пропускает некорректные задания', () => {
    const file = JSON.stringify({
      format: 'studyflow-college',
      version: 1,
      settings: { name: 'Аня', group: '26-DCPS-03', theme: 'dark' },
      tasks: [{ id: 'a', title: 'Эссе', subject: 'Русский язык', due: '2026-12-20', priority: 'high' }, { title: '' }, { id: 'a', title: 'Дубль', due: '2026-12-20' }],
    });
    const r = parseBackup(file, { groups: ['26-DCPS-02', '26-DCPS-03'] });
    expect(r.tasks).toHaveLength(1);
    expect(r.skipped).toBe(2);
    expect(r.settings).toMatchObject({ name: 'Аня', group: '26-DCPS-03', theme: 'dark', onboarded: true });
  });

  it('понятные ошибки для чужих файлов', () => {
    expect(() => parseBackup('{oops')).toThrow('корректным JSON');
    expect(() => parseBackup('{"format":"other"}')).toThrow('другого приложения');
    expect(() => parseBackup('{"a":1}')).toThrow('ни заданий');
  });

  it('объединение по id', () => {
    const a = [t({ id: '1', title: 'старое' }), t({ id: '2' })];
    const merged = mergeTasks(a, [t({ id: '1', title: 'новое' }), t({ id: '3' })]);
    expect(merged.map((x) => x.id).sort()).toEqual(['1', '2', '3']);
    expect(merged.find((x) => x.id === '1').title).toBe('новое');
  });

  it('настройки: неверные значения заменяются значениями по умолчанию', () => {
    const s = normalizeSettings({ theme: 'neon', accent: 'red', group: 'XX', name: 42 }, ['26-DCPS-02']);
    expect(s).toMatchObject({ theme: 'light', accent: '#7257D9', group: '26-DCPS-02', name: '' });
  });
});
