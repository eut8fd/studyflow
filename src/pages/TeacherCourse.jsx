import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, CalendarClock, ClipboardList, Eye, FolderPlus, Lightbulb, ListChecks, Pencil, Plus, Save, SearchX, Trash2 } from 'lucide-react';
import { useContent } from '../context/ContentContext.jsx';
import { useNavigation } from '../context/NavigationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { routeHref } from '../hooks/useHashRoute.js';
import { subjectColor } from '../utils/colors.js';
import { LIMITS, allLessons, blankAssignment, blankModule, courseStats, findCourse, moveItem, validateCourseInfo } from '../utils/content.js';
import { formatShort, parseISODate, pluralize } from '../utils/date.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Field } from '../components/ui/Field.jsx';
import { Switch } from '../components/ui/Switch.jsx';
import { AssignmentFormModal } from '../components/learning/AssignmentFormModal.jsx';
import { SubjectField, TeacherGate } from '../components/learning/TeacherGate.jsx';

const INFO_FIELDS = ['title', 'subject', 'teacher', 'description', 'example'];
const pickInfo = (c) => Object.fromEntries(INFO_FIELDS.map((k) => [k, c[k]]));

function CourseInfo({ course, onSave }) {
  const [info, setInfo] = useState(() => pickInfo(course));
  const [errors, setErrors] = useState({});
  const dirty = JSON.stringify(info) !== JSON.stringify(pickInfo(course));
  const set = (patch) => setInfo((i) => ({ ...i, ...patch }));

  const submit = (e) => {
    e.preventDefault();
    const clean = { ...info, title: info.title.trim(), subject: info.subject.trim(), teacher: info.teacher.trim(), description: info.description.trim() };
    const errs = validateCourseInfo(clean);
    setErrors(errs);
    if (!Object.keys(errs).length) onSave(clean);
  };

  return (
    <Card title="О курсе" icon={Pencil} className="editor-card">
      <form className="form" onSubmit={submit} noValidate>
        <div className="form__row">
          <SubjectField id="ci-subject" value={info.subject} onChange={(subject) => set({ subject })} error={errors.subject} />
          <Field label="Преподаватель" htmlFor="ci-teacher" hint="Необязательно">
            <input id="ci-teacher" className="input" value={info.teacher} maxLength={LIMITS.teacher} onChange={(e) => set({ teacher: e.target.value })} />
          </Field>
        </div>
        <Field label="Название курса" htmlFor="ci-title" error={errors.title} required>
          <input id="ci-title" className="input" value={info.title} maxLength={LIMITS.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Описание" htmlFor="ci-desc" hint="Что студент узнает и чему научится">
          <textarea id="ci-desc" className="input textarea" rows={4} value={info.description} maxLength={LIMITS.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <Switch checked={info.example} onChange={(example) => set({ example })} label="Пример курса" description="Студенты увидят пометку «Пример»: материалы для знакомства с сайтом, а не программа колледжа" />
        <div className="editor-card__foot">
          {dirty && <span className="muted">Есть несохранённые изменения</span>}
          <Button variant="primary" type="submit" icon={Save} disabled={!dirty}>
            Сохранить
          </Button>
        </div>
      </form>
    </Card>
  );
}

function TeacherCoursePage({ params }) {
  const { content, editDraft } = useContent();
  const { navigate } = useNavigation();
  const toast = useToast();
  const course = findCourse(content, params.id);
  const [assignment, setAssignment] = useState(null);
  const [confirm, setConfirm] = useState(null);

  if (!course) {
    return (
      <EmptyState
        icon={SearchX}
        title="Курс не найден"
        text="Возможно, он удалён из черновика."
        action={
          <Button variant="primary" icon={ArrowLeft} onClick={() => navigate('teacher')}>
            Кабинет преподавателя
          </Button>
        }
      />
    );
  }

  // Все правки идут в черновик через копию курса
  const editCourse = (fn) =>
    editDraft((d) => {
      const c = d.courses.find((x) => x.id === course.id);
      if (c) fn(c);
    });

  const saveInfo = (info) => {
    editCourse((c) => Object.assign(c, info));
    toast.success('Курс сохранён');
  };

  const addModule = () => editCourse((c) => c.modules.push(blankModule(c.modules.length + 1)));
  const renameModule = (id, title) =>
    editCourse((c) => {
      const m = c.modules.find((x) => x.id === id);
      if (m) m.title = title.slice(0, LIMITS.title);
    });
  const moveModule = (i, delta) =>
    editCourse((c) => {
      c.modules = moveItem(c.modules, i, delta);
    });
  const moveLesson = (moduleId, i, delta) =>
    editCourse((c) => {
      const m = c.modules.find((x) => x.id === moduleId);
      if (m) m.lessons = moveItem(m.lessons, i, delta);
    });

  const lessonsById = Object.fromEntries(allLessons(course).map((l) => [l.id, l]));
  const stats = courseStats(course);

  const runConfirm = () => {
    const { kind, item } = confirm;
    setConfirm(null);
    if (kind === 'course') {
      editDraft((d) => {
        d.courses = d.courses.filter((x) => x.id !== course.id);
      });
      toast.success('Курс удалён из черновика');
      navigate('teacher');
      return;
    }
    editCourse((c) => {
      if (kind === 'module') {
        const gone = new Set(item.lessons.map((l) => l.id));
        c.modules = c.modules.filter((m) => m.id !== item.id);
        c.assignments.forEach((a) => {
          if (gone.has(a.lessonId)) a.lessonId = '';
        });
      } else if (kind === 'lesson') {
        c.modules.forEach((m) => {
          m.lessons = m.lessons.filter((l) => l.id !== item.id);
        });
        c.assignments.forEach((a) => {
          if (a.lessonId === item.id) a.lessonId = '';
        });
      } else if (kind === 'assignment') {
        c.assignments = c.assignments.filter((a) => a.id !== item.id);
      }
    });
    toast.success('Удалено');
  };

  const saveAssignment = (a) => {
    editCourse((c) => {
      const i = c.assignments.findIndex((x) => x.id === a.id);
      if (i >= 0) c.assignments[i] = a;
      else c.assignments.push(a);
    });
    setAssignment(null);
    toast.success('Задание сохранено');
  };

  const confirmText = confirm
    ? {
        course: { title: 'Удалить курс?', text: `Курс «${course.title}» со всеми уроками и заданиями будет удалён из черновика.`, label: 'Удалить курс' },
        module: {
          title: 'Удалить модуль?',
          text: confirm.item?.lessons?.length ? `В модуле «${confirm.item.title}» ${pluralize(confirm.item.lessons.length, ['урок', 'урока', 'уроков'])} — они тоже будут удалены.` : `Модуль «${confirm.item?.title}» пустой.`,
          label: 'Удалить модуль',
        },
        lesson: { title: 'Удалить урок?', text: `Урок «${confirm.item?.title}» будет удалён вместе с тестом.`, label: 'Удалить урок' },
        assignment: { title: 'Удалить задание?', text: `Задание «${confirm.item?.title}» будет удалено вместе с подсказками.`, label: 'Удалить задание' },
      }[confirm.kind]
    : null;

  return (
    <>
      <a className="back-link" href={routeHref('teacher')}>
        <ArrowLeft size={15} aria-hidden />
        Кабинет преподавателя
      </a>

      <header className="editor-head" style={{ '--c': subjectColor(course.subject) }}>
        <div>
          <div className="course-card__tags">
            <span className="course-card__subject">{course.subject}</span>
            <Badge tone="accent">Черновик</Badge>
            {course.example && <Badge>Пример</Badge>}
          </div>
          <h1 className="editor-head__title">{course.title}</h1>
          <p className="muted">
            {pluralize(stats.lessons, ['урок', 'урока', 'уроков'])} · {pluralize(stats.extras, ['доп. тема', 'доп. темы', 'доп. тем'])} · {pluralize(stats.assignments, ['задание', 'задания', 'заданий'])}
          </p>
        </div>
        <Button icon={Eye} onClick={() => navigate('course', { id: course.id })}>
          Как видит студент
        </Button>
      </header>

      <CourseInfo key={course.id} course={course} onSave={saveInfo} />

      <Card
        title="Программа"
        subtitle="Модули с уроками. Дополнительные темы — для тех, кто не понял урок или хочет глубже"
        icon={ListChecks}
        className="editor-card"
        action={
          <Button size="sm" icon={FolderPlus} onClick={addModule}>
            Модуль
          </Button>
        }
      >
        {course.modules.length ? (
          <ol className="editor-modules">
            {course.modules.map((m, mi) => (
              <li key={m.id} className="editor-module">
                <div className="editor-module__head">
                  <span className="editor-module__num">{mi + 1}</span>
                  <input
                    className="input editor-module__title"
                    value={m.title}
                    maxLength={LIMITS.title}
                    aria-label={`Название модуля ${mi + 1}`}
                    onChange={(e) => renameModule(m.id, e.target.value)}
                    onBlur={(e) => !e.target.value.trim() && renameModule(m.id, `Модуль ${mi + 1}`)}
                  />
                  <div className="editor-tools">
                    <IconButton icon={ArrowUp} label="Модуль выше" size={16} disabled={mi === 0} onClick={() => moveModule(mi, -1)} />
                    <IconButton icon={ArrowDown} label="Модуль ниже" size={16} disabled={mi === course.modules.length - 1} onClick={() => moveModule(mi, 1)} />
                    <IconButton icon={Trash2} label="Удалить модуль" size={16} onClick={() => setConfirm({ kind: 'module', item: m })} />
                  </div>
                </div>
                {m.lessons.length > 0 && (
                  <ul className="editor-lessons">
                    {m.lessons.map((l, li) => (
                      <li key={l.id} className="editor-lesson">
                        <a className="editor-lesson__main" href={routeHref('teacher-lesson', { course: course.id, id: l.id })}>
                          <span className="editor-lesson__title">{l.title}</span>
                          <span className="editor-lesson__meta">
                            {l.kind === 'extra' && (
                              <Badge tone="warning" icon={Lightbulb}>
                                Доп. тема
                              </Badge>
                            )}
                            {l.quiz.length > 0 && <span>{pluralize(l.quiz.length, ['вопрос', 'вопроса', 'вопросов'])}</span>}
                            {l.video && <span>видео</span>}
                            {!l.body && <span className="editor-lesson__warn">нет текста</span>}
                          </span>
                        </a>
                        <div className="editor-tools">
                          <IconButton icon={ArrowUp} label="Выше" size={16} disabled={li === 0} onClick={() => moveLesson(m.id, li, -1)} />
                          <IconButton icon={ArrowDown} label="Ниже" size={16} disabled={li === m.lessons.length - 1} onClick={() => moveLesson(m.id, li, 1)} />
                          <IconButton icon={Trash2} label={`Удалить «${l.title}»`} size={16} onClick={() => setConfirm({ kind: 'lesson', item: l })} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="editor-module__add">
                  <Button size="sm" variant="ghost" icon={Plus} onClick={() => navigate('teacher-lesson', { course: course.id, module: m.id, kind: 'lesson' })}>
                    Урок
                  </Button>
                  <Button size="sm" variant="ghost" icon={Lightbulb} onClick={() => navigate('teacher-lesson', { course: course.id, module: m.id, kind: 'extra' })}>
                    Дополнительная тема
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState compact icon={FolderPlus} title="Модулей нет" text="Добавьте модуль, а в нём — уроки." />
        )}
      </Card>

      <Card
        title="Задания"
        subtitle="Студент видит условие, срок и открывает подсказки по одной"
        icon={ClipboardList}
        className="editor-card"
        action={
          <Button size="sm" icon={Plus} onClick={() => setAssignment(blankAssignment())}>
            Задание
          </Button>
        }
      >
        {course.assignments.length ? (
          <ul className="editor-lessons">
            {course.assignments.map((a) => (
              <li key={a.id} className="editor-lesson">
                <button type="button" className="editor-lesson__main" onClick={() => setAssignment(a)}>
                  <span className="editor-lesson__title">{a.title}</span>
                  <span className="editor-lesson__meta">
                    {a.due && (
                      <span>
                        <CalendarClock size={13} aria-hidden /> до {formatShort(parseISODate(a.due))}
                      </span>
                    )}
                    <span>{pluralize(a.hints.length, ['подсказка', 'подсказки', 'подсказок'])}</span>
                    {a.lessonId && lessonsById[a.lessonId] && <span>к уроку «{lessonsById[a.lessonId].title}»</span>}
                  </span>
                </button>
                <div className="editor-tools">
                  <IconButton icon={Pencil} label={`Изменить «${a.title}»`} size={16} onClick={() => setAssignment(a)} />
                  <IconButton icon={Trash2} label={`Удалить «${a.title}»`} size={16} onClick={() => setConfirm({ kind: 'assignment', item: a })} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact icon={ClipboardList} title="Заданий нет" text="Добавьте задание с подсказками — студенты увидят его на вкладке «Задания» курса." />
        )}
      </Card>

      <div className="editor-danger">
        <Button variant="danger-ghost" icon={Trash2} onClick={() => setConfirm({ kind: 'course' })}>
          Удалить курс
        </Button>
      </div>

      {assignment && <AssignmentFormModal course={course} assignment={assignment} onClose={() => setAssignment(null)} onSave={saveAssignment} />}
      <ConfirmDialog open={!!confirm} title={confirmText?.title} text={confirmText?.text} confirmLabel={confirmText?.label} onConfirm={runConfirm} onCancel={() => setConfirm(null)} />
    </>
  );
}

export default function TeacherCourse({ params }) {
  return (
    <TeacherGate>
      <TeacherCoursePage params={params} />
    </TeacherGate>
  );
}
