import { useRef, useState } from 'react';
import { Bot, Check, Database, Download, ExternalLink, FileJson, GraduationCap, Monitor, Moon, Palette, Presentation, RotateCcw, SlidersHorizontal, Sun, Upload, User } from 'lucide-react';
import { useAi } from '../context/AiContext.jsx';
import { useContent } from '../context/ContentContext.jsx';
import { useLearning } from '../context/LearningContext.jsx';
import { useNotifications } from '../context/NotificationsContext.jsx';
import { useSchedule } from '../context/ScheduleContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useTasks } from '../context/TasksContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDayMonth, parseISODate, pluralize } from '../utils/date.js';
import { ACCENTS } from '../utils/colors.js';
import { shortGroup } from '../utils/schedule.js';
import { DEFAULT_SETTINGS, initials } from '../utils/settings.js';
import { KEYS, clearAppData, readRaw } from '../utils/storage.js';
import { MAX_BACKUP_BYTES, backupFileName, buildBackup, mergeTasks, parseBackup } from '../utils/backup.js';
import { WEEKDAYS } from '../utils/date.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Field, Select } from '../components/ui/Field.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { Switch } from '../components/ui/Switch.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { AiKeyForm } from '../components/learning/AiKeyForm.jsx';

function storageSize() {
  const bytes = Object.values(KEYS).reduce((s, k) => s + (readRaw(k)?.length || 0) * 2, 0);
  return bytes < 1024 ? `${bytes} Б` : `${(bytes / 1024).toFixed(1)} КБ`;
}

export default function Settings() {
  const schedule = useSchedule();
  const { settings, update, replace: replaceSettings, reset: resetSettings } = useSettings();
  const { tasks, replaceTasks } = useTasks();
  const notifications = useNotifications();
  const learning = useLearning();
  const { discardDraft } = useContent();
  const ai = useAi();
  const toast = useToast();

  const [name, setName] = useState(settings.name);
  const [pending, setPending] = useState(null); // разобранный файл импорта, ждёт подтверждения
  const [importMode, setImportMode] = useState('replace');
  const [importing, setImporting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef(null);

  const group = schedule.resolveGroup(settings.group);
  const nameChanged = name.trim() !== settings.name;

  const saveName = (e) => {
    e.preventDefault();
    update({ name: name.trim() });
    setName(name.trim());
    toast.success('Имя сохранено', { text: name.trim() || 'Будет показано «Студент»' });
  };

  const exportData = () => {
    try {
      const data = buildBackup({ settings, tasks, notifications: notifications.state, learning: learning.progress });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('Резервная копия сохранена', { text: `${a.download} · ${pluralize(tasks.length, ['задание', 'задания', 'заданий'])}` });
    } catch (e) {
      toast.error('Не удалось сохранить файл', { text: e.message });
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // тот же файл можно выбрать повторно
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      toast.error('Файл слишком большой', { text: 'Резервная копия StudyFlow не бывает больше 5 МБ' });
      return;
    }
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseBackup(text, { groups: schedule.groups });
      setImportMode(parsed.tasks && tasks.length ? 'merge' : 'replace');
      setPending({ ...parsed, fileName: file.name });
    } catch (err) {
      toast.error('Импорт не выполнен', { text: err.message });
    } finally {
      setImporting(false);
    }
  };

  const applyImport = () => {
    const p = pending;
    setPending(null);
    if (p.tasks) replaceTasks(importMode === 'merge' ? mergeTasks(tasks, p.tasks) : p.tasks);
    if (p.settings) {
      replaceSettings(p.settings);
      setName(p.settings.name);
    }
    if (p.notifications) notifications.replace(p.notifications);
    if (p.learning) learning.replace(p.learning);
    const parts = [];
    if (p.tasks) parts.push(pluralize(p.tasks.length, ['задание', 'задания', 'заданий']));
    if (p.settings) parts.push('настройки');
    if (p.learning) parts.push('прогресс обучения');
    toast.success('Данные импортированы', { text: `${parts.join(', ')}${p.skipped ? ` · пропущено некорректных: ${p.skipped}` : ''}` });
  };

  const resetAll = () => {
    setConfirmReset(false);
    const err = clearAppData();
    if (err) {
      toast.error('Сброс не выполнен', { text: err });
      return;
    }
    replaceTasks([]);
    notifications.reset();
    learning.reset();
    discardDraft();
    ai.clearApiKey();
    ai.startChat(null);
    resetSettings(DEFAULT_SETTINGS);
    setName('');
    toast.success('Локальные данные удалены', { text: 'Задания, прогресс и настройки сброшены' });
  };

  const meta = schedule.meta;

  return (
    <>
      <PageHeader title="Настройки" subtitle="Профиль, оформление и данные приложения" />

      <div className="settings">
        <Card title="Профиль" icon={User} subtitle="Имя показывается в приветствии и в меню">
          <div className="profile-preview">
            <span className="avatar avatar--lg" aria-hidden>{initials(name || settings.name)}</span>
            <div>
              <p className="profile-preview__name">{settings.name || 'Студент'}</p>
              <p className="muted">Группа {group}</p>
            </div>
          </div>
          <form className="form form--row" onSubmit={saveName}>
            <Field label="Имя пользователя" htmlFor="set-name" hint="До 40 символов">
              <input id="set-name" className="input" value={name} maxLength={40} placeholder="Как к вам обращаться" onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
            </Field>
            <Button type="submit" variant="primary" icon={Check} disabled={!nameChanged}>Сохранить</Button>
          </form>
          <Field label="Учебная группа" htmlFor="set-group" hint="По ней строятся расписание, календарь и главная">
            <Select
              id="set-group"
              value={group}
              onChange={(e) => {
                update({ group: e.target.value });
                toast.success('Группа изменена', { text: `Расписание группы ${shortGroup(e.target.value)}` });
              }}
            >
              {schedule.groups.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </Select>
          </Field>
          <Field label="Я на сайте как" hint={settings.role === 'teacher' ? 'Открыт кабинет преподавателя: курсы, уроки, тесты и задания' : 'Преподавателям — кабинет для курсов и заданий'}>
            <Segmented
              label="Роль"
              value={settings.role}
              onChange={(role) => {
                update({ role });
                toast.success(role === 'teacher' ? 'Кабинет преподавателя включён' : 'Режим студента', { text: role === 'teacher' ? 'Он появился в меню слева' : undefined });
              }}
              options={[
                { value: 'student', label: 'Студент', icon: GraduationCap },
                { value: 'teacher', label: 'Преподаватель', icon: Presentation },
              ]}
            />
          </Field>
        </Card>

        <Card title="Оформление" icon={Palette} subtitle="Сохраняется в этом браузере">
          <Field label="Тема">
            <Segmented
              label="Тема оформления"
              value={settings.theme}
              onChange={(theme) => update({ theme })}
              options={[
                { value: 'light', label: 'Светлая', icon: Sun },
                { value: 'dark', label: 'Тёмная', icon: Moon },
                { value: 'system', label: 'Системная', icon: Monitor },
              ]}
            />
          </Field>
          <Field label="Акцентный цвет">
            <div className="swatches" role="radiogroup" aria-label="Акцентный цвет">
              {ACCENTS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  role="radio"
                  aria-checked={settings.accent === a.value}
                  aria-label={a.label}
                  title={a.label}
                  className={`swatch ${settings.accent === a.value ? 'is-on' : ''}`}
                  style={{ '--sw': a.value }}
                  onClick={() => update({ accent: a.value })}
                >
                  {settings.accent === a.value && <Check size={14} aria-hidden />}
                </button>
              ))}
            </div>
          </Field>
        </Card>

        <Card title="Интерфейс" icon={SlidersHorizontal} subtitle="Как выглядят списки и расписание">
          <Field label="Плотность">
            <Segmented
              label="Плотность интерфейса"
              value={settings.density}
              onChange={(density) => update({ density })}
              options={[
                { value: 'comfortable', label: 'Обычная' },
                { value: 'compact', label: 'Компактная' },
              ]}
            />
          </Field>
          <Field label="Цвет карточек занятий">
            <Segmented
              label="Цвет карточек занятий"
              value={settings.colorBy}
              onChange={(colorBy) => update({ colorBy })}
              options={[
                { value: 'subject', label: 'По предмету' },
                { value: 'type', label: 'По типу занятия' },
              ]}
            />
          </Field>
          <Field label="Вид расписания на компьютере">
            <Segmented
              label="Вид расписания"
              value={settings.scheduleView}
              onChange={(scheduleView) => update({ scheduleView })}
              options={[
                { value: 'grid', label: 'Сетка недели' },
                { value: 'list', label: 'По дням' },
              ]}
            />
          </Field>
          <div className="switches">
            <Switch checked={settings.showTeacher} onChange={(showTeacher) => update({ showTeacher })} label="Преподаватели в карточках" description="Имя преподавателя под названием предмета" />
            <Switch checked={settings.motion} onChange={(motion) => update({ motion })} label="Анимации" description="Плавные переходы и появление карточек" />
          </div>
        </Card>

        <Card title="ИИ-помощник" icon={Bot} subtitle="Объясняет темы и подсказывает по заданиям">
          <AiKeyForm compact={!!ai.apiKey} />
        </Card>

        <Card title="Данные" icon={Database} subtitle={`В браузере: ${pluralize(tasks.length, ['задание', 'задания', 'заданий'])}, ${storageSize()}`}>
          <div className="data-actions">
            <div className="data-action">
              <div>
                <p className="data-action__title">Экспорт в JSON</p>
                <p className="muted">Задания, прогресс курсов и настройки одним файлом — для резервной копии или переноса на другое устройство. Ключ ИИ в файл не попадает.</p>
              </div>
              <Button icon={Download} onClick={exportData}>Скачать</Button>
            </div>
            <div className="data-action">
              <div>
                <p className="data-action__title">Импорт из JSON</p>
                <p className="muted">Файл, сохранённый через «Экспорт». Перед заменой данных появится подтверждение.</p>
              </div>
              <Button icon={Upload} loading={importing} onClick={() => fileRef.current?.click()}>Выбрать файл</Button>
              <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={onFile} data-testid="import-input" />
            </div>
            <div className="data-action data-action--danger">
              <div>
                <p className="data-action__title">Сброс локальных данных</p>
                <p className="muted">Удалит задания, прогресс курсов, черновик преподавателя, ключ ИИ, имя и настройки из этого браузера. Расписание и курсы на сайте останутся.</p>
              </div>
              <Button variant="danger-ghost" icon={RotateCcw} onClick={() => setConfirmReset(true)}>Сбросить</Button>
            </div>
          </div>
        </Card>

        <Card title="О расписании" icon={FileJson} className="settings__about">
          <dl className="details">
            <div className="details__row">
              <dt>Источник</dt>
              <dd>
                <a href={meta.source} target="_blank" rel="noreferrer" className="link">
                  {meta.title} · {meta.college} <ExternalLink size={13} aria-hidden />
                </a>
              </dd>
            </div>
            <div className="details__row">
              <dt>Семестр</dt>
              <dd>
                {formatDayMonth(schedule.start)} {schedule.start.getFullYear()} – {formatDayMonth(schedule.end)} {schedule.end.getFullYear()}, {schedule.totalWeeks} недель
              </dd>
            </div>
            {meta.preliminary && (
              <div className="details__row">
                <dt>Предварительно</dt>
                <dd>Недели {meta.preliminary.fromWeek}–{meta.preliminary.toWeek} — так отмечены в источнике</dd>
              </div>
            )}
            <div className="details__row">
              <dt>Группы</dt>
              <dd>{schedule.groups.map(shortGroup).join(', ')}</dd>
            </div>
            <div className="details__row">
              <dt>Перенесено</dt>
              <dd>{formatDayMonth(parseISODate(meta.importedAt))} {meta.importedAt.slice(0, 4)}</dd>
            </div>
            <div className="details__row">
              <dt>Не показывается</dt>
              <dd>
                <ul className="plain-list">
                  <li>Суббота и воскресенье</li>
                  {schedule.hidden.map((h) => (
                    <li key={`${h.group}-${h.day}-${h.subject}`}>
                      {h.subject}, {WEEKDAYS[h.day].toLowerCase()} — группа {shortGroup(h.group)}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <ConfirmDialog
        open={!!pending}
        tone="primary"
        title="Импортировать данные?"
        confirmLabel="Импортировать"
        onConfirm={applyImport}
        onCancel={() => setPending(null)}
      >
        {pending && (
          <div className="import-summary">
            <p className="muted">Файл: {pending.fileName}{pending.exportedAt ? ` · создан ${new Date(pending.exportedAt).toLocaleString('ru-RU')}` : ''}</p>
            <ul className="plain-list">
              {pending.tasks && <li>Заданий в файле: {pending.tasks.length}{pending.skipped ? ` (некорректных пропущено: ${pending.skipped})` : ''}</li>}
              {pending.settings && <li>Настройки: имя «{pending.settings.name || 'Студент'}», группа {pending.settings.group}</li>}
              {pending.learning && <li>Прогресс курсов: {pluralize(Object.values(pending.learning.lessons).filter((l) => l.done).length, ['пройденный урок', 'пройденных урока', 'пройденных уроков'])} — заменит текущий</li>}
            </ul>
            {pending.tasks && tasks.length > 0 && (
              <Segmented
                label="Что сделать с текущими заданиями"
                value={importMode}
                onChange={setImportMode}
                options={[
                  { value: 'merge', label: 'Объединить' },
                  { value: 'replace', label: 'Заменить' },
                ]}
              />
            )}
            {pending.tasks && tasks.length > 0 && (
              <p className="muted">
                {importMode === 'merge'
                  ? 'Задания из файла добавятся к текущим, совпадающие обновятся.'
                  : `Текущие задания (${tasks.length}) будут заменены заданиями из файла.`}
              </p>
            )}
          </div>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmReset}
        title="Сбросить все данные?"
        text="Будут удалены все задания, прогресс курсов, черновик преподавателя, ключ ИИ, имя, группа и настройки оформления в этом браузере. Отменить это нельзя — сначала можно сохранить резервную копию."
        confirmLabel="Удалить всё"
        onConfirm={resetAll}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  );
}
