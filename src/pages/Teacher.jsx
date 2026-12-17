import { useRef, useState } from 'react';
import { BookOpen, CircleCheck, ClipboardList, Eye, FileUp, ListChecks, Pencil, Plus, Presentation, RotateCcw, Trash2, UploadCloud } from 'lucide-react';
import { useContent } from '../context/ContentContext.jsx';
import { useNavigation } from '../context/NavigationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { subjectColor } from '../utils/colors.js';
import { MAX_CONTENT_BYTES, blankCourse, courseStats, parseContent, validateCourseInfo } from '../utils/content.js';
import { pluralize } from '../utils/date.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Field } from '../components/ui/Field.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { SubjectField, TeacherGate } from '../components/learning/TeacherGate.jsx';
import { PublishModal } from '../components/learning/PublishModal.jsx';

function NewCourseModal({ onClose, onCreate }) {
  const [draft, setDraft] = useState(() => blankCourse());
  const [errors, setErrors] = useState({});
  const submit = (e) => {
    e.preventDefault();
    const course = { ...draft, title: draft.title.trim(), subject: draft.subject.trim(), description: draft.description.trim() };
    const errs = validateCourseInfo(course);
    setErrors(errs);
    if (!Object.keys(errs).length) onCreate(course);
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Новый курс"
      description="Уроки, тесты и задания добавите на следующем шаге"
      size="md"
      footer={
        <>
          <Button onClick={onClose}>Отмена</Button>
          <Button variant="primary" type="submit" form="new-course" icon={Plus}>
            Создать курс
          </Button>
        </>
      }
    >
      <form id="new-course" className="form" onSubmit={submit} noValidate>
        <SubjectField id="nc-subject" value={draft.subject} onChange={(subject) => setDraft((d) => ({ ...d, subject }))} error={errors.subject} />
        <Field label="Название курса" htmlFor="nc-title" error={errors.title} required>
          <input id="nc-title" className="input" value={draft.title} maxLength={120} placeholder="Например: Производная и её применение" onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} />
        </Field>
        <Field label="Описание" htmlFor="nc-desc" hint="Что студент узнает и чему научится">
          <textarea id="nc-desc" className="input textarea" rows={3} value={draft.description} maxLength={4000} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} />
        </Field>
        <Field label="Преподаватель" htmlFor="nc-teacher" hint="Необязательно — показывается студентам на странице курса">
          <input id="nc-teacher" className="input" value={draft.teacher} maxLength={80} onChange={(e) => setDraft((d) => ({ ...d, teacher: e.target.value }))} />
        </Field>
      </form>
    </Modal>
  );
}

function TeacherPage() {
  const { content, draft, hasChanges, editDraft, replaceDraft, discardDraft } = useContent();
  const { navigate } = useNavigation();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [importing, setImporting] = useState(null);
  const fileRef = useRef(null);

  const create = (course) => {
    editDraft((d) => {
      d.courses.unshift(course);
    });
    setCreating(false);
    toast.success('Курс создан', { text: 'Добавьте уроки и задания' });
    navigate('teacher-course', { id: course.id });
  };

  const remove = () => {
    const c = removing;
    setRemoving(null);
    editDraft((d) => {
      d.courses = d.courses.filter((x) => x.id !== c.id);
    });
    toast.success('Курс удалён из черновика', { text: c.title });
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_CONTENT_BYTES) {
      toast.error('Файл слишком большой', { text: 'Файл курсов не может быть больше 5 МБ' });
      return;
    }
    try {
      setImporting({ content: parseContent(await file.text()), name: file.name });
    } catch (err) {
      toast.error('Файл не загружен', { text: err.message });
    }
  };

  const courses = content.courses;
  return (
    <>
      <PageHeader
        title="Кабинет преподавателя"
        subtitle="Курсы, уроки, тесты и задания с подсказками для студентов"
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
            Новый курс
          </Button>
        }
      />

      <Card className={`publish-card ${hasChanges ? 'is-dirty' : ''}`} title="Публикация" icon={UploadCloud}>
        <div className="publish-card__row">
          <p className="publish-card__status">
            {hasChanges ? (
              <>
                <Badge tone="warning">Есть неопубликованные изменения</Badge>
                <span className="muted">Их видите только вы, в этом браузере. Чтобы студенты увидели материалы, опубликуйте их.</span>
              </>
            ) : (
              <>
                <Badge tone="success" icon={CircleCheck}>
                  Всё опубликовано
                </Badge>
                <span className="muted">{draft ? 'Черновик совпадает с материалами на сайте.' : 'Изменения сохраняются черновиком в этом браузере, пока вы их не опубликуете.'}</span>
              </>
            )}
          </p>
          <div className="publish-card__actions">
            <Button variant={hasChanges ? 'primary' : 'secondary'} icon={UploadCloud} onClick={() => setPublishing(true)} disabled={!courses.length && !hasChanges}>
              Опубликовать
            </Button>
            <Button icon={FileUp} onClick={() => fileRef.current?.click()}>
              Загрузить файл
            </Button>
            {draft && (
              <Button variant="danger-ghost" icon={RotateCcw} onClick={() => setConfirmDiscard(true)} disabled={!hasChanges}>
                Отменить изменения
              </Button>
            )}
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={onFile} />
          </div>
        </div>
      </Card>

      {courses.length ? (
        <div className="teacher-courses">
          {courses.map((c) => {
            const s = courseStats(c);
            return (
              <article key={c.id} className="card teacher-course" style={{ '--c': subjectColor(c.subject) }}>
                <div className="teacher-course__main">
                  <div className="course-card__tags">
                    <span className="course-card__subject">{c.subject}</span>
                    {c.example && <Badge>Пример</Badge>}
                  </div>
                  <h2 className="teacher-course__title">{c.title}</h2>
                  <ul className="course-card__meta">
                    <li>
                      <BookOpen size={14} aria-hidden />
                      {pluralize(s.lessons, ['урок', 'урока', 'уроков'])}
                      {s.extras ? ` + ${s.extras} доп.` : ''}
                    </li>
                    <li>
                      <ListChecks size={14} aria-hidden />
                      {pluralize(s.quizzes, ['тест', 'теста', 'тестов'])}
                    </li>
                    <li>
                      <ClipboardList size={14} aria-hidden />
                      {pluralize(s.assignments, ['задание', 'задания', 'заданий'])}
                    </li>
                  </ul>
                </div>
                <div className="teacher-course__actions">
                  <Button variant="primary" icon={Pencil} onClick={() => navigate('teacher-course', { id: c.id })}>
                    Редактировать
                  </Button>
                  <Button icon={Eye} onClick={() => navigate('course', { id: c.id })}>
                    Как видит студент
                  </Button>
                  <Button variant="danger-ghost" icon={Trash2} onClick={() => setRemoving(c)} aria-label={`Удалить курс «${c.title}»`} title="Удалить курс" />
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Presentation}
          title="Курсов пока нет"
          text="Создайте курс по своему предмету: модули, уроки с видео и тестами, задания с подсказками."
          action={
            <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
              Создать курс
            </Button>
          }
        />
      )}

      {creating && <NewCourseModal onClose={() => setCreating(false)} onCreate={create} />}
      {publishing && <PublishModal content={content} onClose={() => setPublishing(false)} />}

      <ConfirmDialog
        open={!!removing}
        title="Удалить курс?"
        text={removing ? `Курс «${removing.title}» со всеми уроками и заданиями будет удалён из черновика. На сайте он пропадёт после публикации.` : ''}
        confirmLabel="Удалить курс"
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      />
      <ConfirmDialog
        open={confirmDiscard}
        title="Отменить все изменения?"
        text="Черновик будет удалён, и вы снова увидите материалы, которые сейчас на сайте. Отменить это нельзя — при необходимости сначала сохраните файл через «Опубликовать»."
        confirmLabel="Отменить изменения"
        onConfirm={() => {
          setConfirmDiscard(false);
          discardDraft();
          toast.success('Изменения отменены');
        }}
        onCancel={() => setConfirmDiscard(false)}
      />
      <ConfirmDialog
        open={!!importing}
        tone="primary"
        title="Загрузить материалы из файла?"
        text={importing ? `В файле «${importing.name}» ${pluralize(importing.content.courses.length, ['курс', 'курса', 'курсов'])}. Он заменит ваш текущий черновик.` : ''}
        confirmLabel="Загрузить"
        onConfirm={() => {
          replaceDraft(importing.content);
          setImporting(null);
          toast.success('Материалы загружены в черновик');
        }}
        onCancel={() => setImporting(null)}
      />
    </>
  );
}

export default function Teacher() {
  return (
    <TeacherGate>
      <TeacherPage />
    </TeacherGate>
  );
}
