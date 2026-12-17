import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, CircleHelp, Eye, FilePen, Link2, ListChecks, Plus, Save, SearchX, Trash2, Video, X } from 'lucide-react';
import { useContent } from '../context/ContentContext.jsx';
import { useNavigation } from '../context/NavigationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { routeHref } from '../hooks/useHashRoute.js';
import { LESSON_KINDS, LIMITS, blankLesson, blankQuestion, cleanQuestion, findCourse, moveItem, safeUrl, validateLesson, videoEmbed } from '../utils/content.js';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Field, Select } from '../components/ui/Field.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { Markdown } from '../components/learning/Markdown.jsx';
import { TeacherGate } from '../components/learning/TeacherGate.jsx';

const SYNTAX = [
  ['## Заголовок', 'заголовок раздела'],
  ['**жирный**, *курсив*', 'выделение'],
  ['- пункт', 'список; «1. пункт» — нумерованный'],
  ['`код`', 'код в строке; блок кода — между строками ```'],
  ['> текст', 'цитата или важное замечание'],
  ['[текст](https://…)', 'ссылка'],
];

// В файле адреса хранятся закодированными (%D0%A1…) — в форме показываем
// их по-человечески, при сохранении они снова кодируются
function readableUrl(url) {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
}
const forForm = (lesson) => ({ ...structuredClone(lesson), video: readableUrl(lesson.video), links: lesson.links.map((k) => ({ ...k, url: readableUrl(k.url) })) });

function findLesson(course, id) {
  for (const m of course.modules) {
    const lesson = m.lessons.find((l) => l.id === id);
    if (lesson) return { lesson, moduleId: m.id };
  }
  return null;
}

function QuestionEditor({ q, index, count, error, onChange, onMove, onRemove }) {
  const set = (patch) => onChange({ ...q, ...patch });
  const setOption = (i, value) => set({ options: q.options.map((o, j) => (j === i ? value : o)) });
  const removeOption = (i) => {
    const options = q.options.filter((_, j) => j !== i);
    // Правильный ответ остаётся на том же варианте, если удалили другой
    const answer = q.answer === i ? 0 : q.answer > i ? q.answer - 1 : q.answer;
    set({ options, answer });
  };
  return (
    <li className={`qedit ${error ? 'has-error' : ''}`}>
      <div className="qedit__head">
        <span className="qedit__num">Вопрос {index + 1}</span>
        <div className="editor-tools">
          <IconButton icon={ArrowUp} label="Вопрос выше" size={16} disabled={index === 0} onClick={() => onMove(-1)} />
          <IconButton icon={ArrowDown} label="Вопрос ниже" size={16} disabled={index === count - 1} onClick={() => onMove(1)} />
          <IconButton icon={Trash2} label={`Удалить вопрос ${index + 1}`} size={16} onClick={onRemove} />
        </div>
      </div>
      <textarea className="input textarea" rows={2} value={q.q} maxLength={LIMITS.question} placeholder="Текст вопроса" aria-label={`Текст вопроса ${index + 1}`} onChange={(e) => set({ q: e.target.value })} />
      <fieldset className="qedit__options">
        <legend className="field__hint">Варианты ответа — отметьте правильный</legend>
        {q.options.map((o, i) => (
          <div key={i} className={`qedit__option ${q.answer === i ? 'is-correct' : ''}`}>
            <input type="radio" name={`answer-${q.id}`} checked={q.answer === i} onChange={() => set({ answer: i })} aria-label={`Вариант ${i + 1} — правильный`} />
            <input className="input" value={o} maxLength={LIMITS.option} placeholder={`Вариант ${i + 1}`} aria-label={`Вариант ${i + 1}`} onChange={(e) => setOption(i, e.target.value)} />
            <IconButton icon={X} label={`Убрать вариант ${i + 1}`} size={16} disabled={q.options.length <= 2} onClick={() => removeOption(i)} />
          </div>
        ))}
        {q.options.length < LIMITS.options && (
          <Button size="sm" variant="ghost" icon={Plus} onClick={() => set({ options: [...q.options, ''] })}>
            Вариант
          </Button>
        )}
      </fieldset>
      <textarea className="input textarea" rows={2} value={q.explain} maxLength={LIMITS.explain} placeholder="Пояснение: почему этот ответ правильный (студент увидит после проверки)" aria-label={`Пояснение к вопросу ${index + 1}`} onChange={(e) => set({ explain: e.target.value })} />
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}

function LessonEditor({ course, params }) {
  const { editDraft } = useContent();
  const { navigate } = useNavigation();
  const toast = useToast();
  const found = params.id ? findLesson(course, params.id) : null;
  const isNew = !params.id;

  // Форма заполняется один раз; после сохранения «исходным» становится сохранённое
  const [initial, setInitial] = useState(() => {
    if (found) return { lesson: forForm(found.lesson), moduleId: found.moduleId };
    const moduleId = course.modules.some((m) => m.id === params.module) ? params.module : course.modules[0]?.id || '';
    return { lesson: blankLesson(params.kind === 'extra' ? 'extra' : 'lesson'), moduleId };
  });

  const [lesson, setLesson] = useState(initial.lesson);
  const [moduleId, setModuleId] = useState(initial.moduleId);
  const [errors, setErrors] = useState({});
  const [view, setView] = useState('edit');
  const [leaving, setLeaving] = useState(false);
  const dirty = isNew || JSON.stringify({ lesson, moduleId }) !== JSON.stringify(initial);

  // Закрытие вкладки с несохранённым уроком — браузер переспросит
  useEffect(() => {
    if (!dirty) return undefined;
    const onUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  if (params.id && !found) {
    return (
      <EmptyState
        icon={SearchX}
        title="Урок не найден"
        text="Возможно, он удалён из черновика."
        action={
          <Button variant="primary" icon={ArrowLeft} onClick={() => navigate('teacher-course', { id: course.id })}>
            К курсу
          </Button>
        }
      />
    );
  }

  const set = (patch) => setLesson((l) => ({ ...l, ...patch }));
  const setQuestion = (i, q) => set({ quiz: lesson.quiz.map((x, j) => (j === i ? q : x)) });
  const setLink = (i, patch) => set({ links: lesson.links.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const video = lesson.video.trim() ? videoEmbed(lesson.video.trim()) : null;

  const save = (e) => {
    e.preventDefault();
    // Пустые строки ссылок просто убираем — это не ошибка
    const links = lesson.links.filter((k) => k.title.trim() || k.url.trim()).map((k) => ({ title: k.title.trim(), url: k.url.trim() }));
    const candidate = { ...lesson, title: lesson.title.trim(), summary: lesson.summary.trim(), video: lesson.video.trim(), links };
    const errs = validateLesson(candidate);
    if (!moduleId) errs.module = 'Сначала добавьте в курс модуль';
    setLesson((l) => ({ ...l, links }));
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error('Урок не сохранён', { text: 'Исправьте отмеченные поля' });
      requestAnimationFrame(() => document.querySelector('.lesson-editor .has-error')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      return;
    }
    const clean = {
      ...candidate,
      video: safeUrl(candidate.video),
      body: candidate.body.replace(/\s+$/, ''),
      duration: Math.min(LIMITS.duration, Math.max(0, Math.round(Number(candidate.duration) || 0))),
      links: links.map((k) => ({ title: k.title || safeUrl(k.url), url: safeUrl(k.url) })),
      quiz: candidate.quiz.map(cleanQuestion),
    };
    editDraft((d) => {
      const c = d.courses.find((x) => x.id === course.id);
      if (!c) return;
      let place = -1;
      for (const m of c.modules) {
        const i = m.lessons.findIndex((l) => l.id === clean.id);
        if (i < 0) continue;
        if (m.id === moduleId) place = i;
        m.lessons.splice(i, 1);
      }
      const target = c.modules.find((m) => m.id === moduleId);
      if (place >= 0) target.lessons.splice(place, 0, clean);
      else target.lessons.push(clean);
    });
    toast.success(isNew ? 'Урок добавлен' : 'Урок сохранён', { text: clean.title });
    setLesson(forForm(clean));
    setInitial({ lesson: forForm(clean), moduleId });
    // Новый урок получает свой адрес — без записи в истории, чтобы «назад» не открыл пустую форму
    if (isNew) navigate('teacher-lesson', { course: course.id, id: clean.id }, { replace: true });
  };

  const back = (e) => {
    if (!dirty) return;
    e.preventDefault();
    setLeaving(true);
  };

  return (
    <form className="lesson-editor" onSubmit={save} noValidate>
      <a className="back-link" href={routeHref('teacher-course', { id: course.id })} onClick={back}>
        <ArrowLeft size={15} aria-hidden />
        {course.title}
      </a>

      <header className="editor-head">
        <div>
          <h1 className="editor-head__title">{isNew ? (lesson.kind === 'extra' ? 'Новая дополнительная тема' : 'Новый урок') : lesson.title || 'Урок'}</h1>
          <p className="muted">{dirty ? 'Есть несохранённые изменения' : 'Все изменения сохранены в черновик'}</p>
        </div>
        <div className="editor-head__actions">
          {!isNew && (
            <Button icon={Eye} onClick={() => navigate('lesson', { course: course.id, id: lesson.id })} disabled={dirty} title={dirty ? 'Сначала сохраните урок' : undefined}>
              Как видит студент
            </Button>
          )}
          <Button variant="primary" type="submit" icon={Save}>
            Сохранить
          </Button>
        </div>
      </header>

      <Card title="Основное" icon={FilePen} className="editor-card">
        <div className="form">
          <Field label="Название" htmlFor="le-title" error={errors.title} required>
            <input id="le-title" className="input" value={lesson.title} maxLength={LIMITS.title} placeholder={lesson.kind === 'extra' ? 'Например: Повторение — дроби' : 'Например: Производная сложной функции'} aria-invalid={!!errors.title} onChange={(e) => set({ title: e.target.value })} />
          </Field>
          <div className="form__row">
            <Field label="Вид" hint={lesson.kind === 'extra' ? 'Для тех, кто не понял урок или хочет глубже' : 'Входит в основную программу'}>
              <Segmented label="Вид материала" value={lesson.kind} onChange={(kind) => set({ kind })} options={LESSON_KINDS} />
            </Field>
            <Field label="Модуль" htmlFor="le-module" error={errors.module}>
              <Select id="le-module" value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
                {course.modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="form__row">
            <Field label="Кратко" htmlFor="le-summary" hint="Одна строка в списке уроков">
              <input id="le-summary" className="input" value={lesson.summary} maxLength={LIMITS.summary} onChange={(e) => set({ summary: e.target.value })} />
            </Field>
            <Field label="Длительность, минут" htmlFor="le-duration" className="field--narrow">
              <input id="le-duration" className="input" type="number" min={0} max={LIMITS.duration} step={5} value={lesson.duration || ''} onChange={(e) => set({ duration: e.target.value === '' ? 0 : Number(e.target.value) })} />
            </Field>
          </div>
        </div>
      </Card>

      <Card
        title="Материал урока"
        icon={FilePen}
        className="editor-card"
        action={<Segmented size="sm" label="Режим" value={view} onChange={setView} options={[{ value: 'edit', label: 'Текст' }, { value: 'preview', label: 'Предпросмотр' }]} />}
      >
        {view === 'edit' ? (
          <>
            <textarea className="input textarea lesson-editor__body" rows={16} value={lesson.body} maxLength={LIMITS.body} aria-label="Текст урока" placeholder="Объясните тему: определения, примеры, разбор задач…" onChange={(e) => set({ body: e.target.value })} />
            <details className="syntax">
              <summary>
                <CircleHelp size={15} aria-hidden />
                Как оформлять текст
              </summary>
              <dl className="syntax__list">
                {SYNTAX.map(([code, text]) => (
                  <div key={code}>
                    <dt>
                      <code>{code}</code>
                    </dt>
                    <dd>{text}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </>
        ) : lesson.body.trim() ? (
          <Markdown text={lesson.body} className="study-lesson__body lesson-editor__preview" />
        ) : (
          <EmptyState compact icon={FilePen} title="Текста пока нет" />
        )}
      </Card>

      <Card title="Видео и ссылки" icon={Video} className="editor-card">
        <div className="form">
          <Field label="Видео" htmlFor="le-video" error={errors.video} hint={video ? (video.kind === 'link' ? 'Студент увидит ссылку на видео' : 'Видео встроится в урок') : 'Ссылка на YouTube или Vimeo — встроится в урок'}>
            <input id="le-video" className="input" type="url" inputMode="url" value={lesson.video} maxLength={LIMITS.url} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => set({ video: e.target.value })} />
          </Field>
          <fieldset className="editor-list">
            <legend className="field__label">Полезные материалы</legend>
            {lesson.links.map((k, i) => (
              <div className={`link-edit ${errors[`link-${i}`] ? 'has-error' : ''}`} key={i}>
                <Link2 size={16} aria-hidden className="link-edit__icon" />
                <input className="input" value={k.title} maxLength={LIMITS.title} placeholder="Название" aria-label={`Название ссылки ${i + 1}`} onChange={(e) => setLink(i, { title: e.target.value })} />
                <input className="input" type="url" inputMode="url" value={k.url} maxLength={LIMITS.url} placeholder="https://…" aria-label={`Адрес ссылки ${i + 1}`} onChange={(e) => setLink(i, { url: e.target.value })} />
                <IconButton icon={Trash2} label={`Удалить ссылку ${i + 1}`} size={16} onClick={() => set({ links: lesson.links.filter((_, j) => j !== i) })} />
                {errors[`link-${i}`] && (
                  <p className="field__error link-edit__error" role="alert">
                    {errors[`link-${i}`]}
                  </p>
                )}
              </div>
            ))}
            {lesson.links.length < LIMITS.links && (
              <Button size="sm" icon={Plus} onClick={() => set({ links: [...lesson.links, { title: '', url: '' }] })}>
                Ссылка
              </Button>
            )}
          </fieldset>
        </div>
      </Card>

      <Card
        title="Тест по уроку"
        subtitle="Проверка понимания. От 70% урок засчитывается, при меньшем результате студенту предложат дополнительные темы"
        icon={ListChecks}
        className="editor-card"
      >
        {lesson.quiz.length > 0 && (
          <ol className="qedit-list">
            {lesson.quiz.map((q, i) => (
              <QuestionEditor
                key={q.id}
                q={q}
                index={i}
                count={lesson.quiz.length}
                error={errors[`q-${i}`]}
                onChange={(next) => setQuestion(i, next)}
                onMove={(delta) => set({ quiz: moveItem(lesson.quiz, i, delta) })}
                onRemove={() => set({ quiz: lesson.quiz.filter((_, j) => j !== i) })}
              />
            ))}
          </ol>
        )}
        {lesson.quiz.length < LIMITS.questions && (
          <Button icon={Plus} onClick={() => set({ quiz: [...lesson.quiz, blankQuestion()] })}>
            {lesson.quiz.length ? 'Ещё вопрос' : 'Добавить вопрос'}
          </Button>
        )}
      </Card>

      <div className="editor-savebar">
        <span className="muted">{dirty ? 'Есть несохранённые изменения' : 'Сохранено'}</span>
        <Button variant="primary" type="submit" icon={Save}>
          Сохранить урок
        </Button>
      </div>

      <ConfirmDialog
        open={leaving}
        title="Уйти без сохранения?"
        text="Изменения в этом уроке пропадут."
        confirmLabel="Уйти"
        cancelLabel="Остаться"
        onConfirm={() => {
          setLeaving(false);
          navigate('teacher-course', { id: course.id });
        }}
        onCancel={() => setLeaving(false)}
      />
    </form>
  );
}

function TeacherLessonPage({ params }) {
  const { content } = useContent();
  const { navigate } = useNavigation();
  const course = findCourse(content, params.course);
  if (!course) {
    return (
      <EmptyState
        icon={SearchX}
        title="Курс не найден"
        action={
          <Button variant="primary" icon={ArrowLeft} onClick={() => navigate('teacher')}>
            Кабинет преподавателя
          </Button>
        }
      />
    );
  }
  return <LessonEditor course={course} params={params} />;
}

export default function TeacherLesson({ params }) {
  return (
    <TeacherGate>
      <TeacherLessonPage params={params} />
    </TeacherGate>
  );
}
