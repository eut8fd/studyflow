import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, GraduationCap, Presentation, Search, Trophy } from 'lucide-react';
import { useContent } from '../context/ContentContext.jsx';
import { useLearning } from '../context/LearningContext.jsx';
import { useSchedule } from '../context/ScheduleContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { routeHref } from '../hooks/useHashRoute.js';
import { subjectColor } from '../utils/colors.js';
import { contentSubjects } from '../utils/content.js';
import { pluralize } from '../utils/date.js';
import { continuePoint, courseProgress, learningTotals } from '../utils/learning.js';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Select } from '../components/ui/Field.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { ContentGate } from '../components/learning/ContentGate.jsx';
import { CourseCard } from '../components/learning/CourseCard.jsx';

const SHOW = [
  { value: 'all', label: 'Все' },
  { value: 'started', label: 'Начатые' },
  { value: 'done', label: 'Пройденные' },
];

function CoursesPage() {
  const { content, viewingDraft } = useContent();
  const { progress } = useLearning();
  const schedule = useSchedule();
  const { settings } = useSettings();
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [show, setShow] = useState('all');

  // Курсы по предметам своей группы — первыми
  const mySubjects = useMemo(() => new Set(schedule.subjects(schedule.resolveGroup(settings.group))), [schedule, settings.group]);
  const subjects = contentSubjects(content);
  const totals = learningTotals(content, progress);
  const resume = continuePoint(content, progress);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return content.courses
      .map((c) => ({ course: c, p: courseProgress(c, progress), mine: mySubjects.has(c.subject) }))
      .filter(({ course, p }) => {
        if (subject && course.subject !== subject) return false;
        if (show === 'started' && (!p.started || p.completed)) return false;
        if (show === 'done' && !p.completed) return false;
        if (!q) return true;
        const lessons = course.modules.flatMap((m) => m.lessons.map((l) => l.title)).join(' ');
        return `${course.title} ${course.subject} ${course.description} ${lessons}`.toLowerCase().includes(q);
      })
      .sort((a, b) => Number(b.mine) - Number(a.mine) || Number(a.course.example) - Number(b.course.example));
  }, [content, progress, query, subject, show, mySubjects]);

  return (
    <>
      <PageHeader title="Курсы" subtitle="Уроки, задания и дополнительные темы по предметам колледжа" />

      {viewingDraft && (
        <a className="note note--accent draft-note" href={routeHref('teacher')}>
          <Presentation size={16} aria-hidden />
          <span>Вы видите черновик из кабинета преподавателя. Студенты увидят изменения после публикации.</span>
          <ArrowRight size={15} aria-hidden />
        </a>
      )}

      {(resume?.lesson || totals.started > 0) && (
        <section className="learn-hero">
          {resume?.lesson ? (
            <a className="learn-hero__resume" href={routeHref('lesson', { course: resume.course.id, id: resume.lesson.id })} style={{ '--c': subjectColor(resume.course.subject) }}>
              <span className="learn-hero__icon" aria-hidden>
                <BookOpen size={20} />
              </span>
              <span className="learn-hero__text">
                <span className="learn-hero__label">Продолжить обучение</span>
                <span className="learn-hero__title">{resume.lesson.title}</span>
                <span className="muted">
                  {resume.course.title} · пройдено {resume.progress.done} из {resume.progress.total}
                </span>
              </span>
              <ArrowRight size={18} aria-hidden className="learn-hero__arrow" />
            </a>
          ) : (
            <div className="learn-hero__resume">
              <span className="learn-hero__icon" aria-hidden>
                <Trophy size={20} />
              </span>
              <span className="learn-hero__text">
                <span className="learn-hero__label">Хорошая работа</span>
                <span className="learn-hero__title">Начатые курсы пройдены</span>
              </span>
            </div>
          )}
          <div className="learn-hero__stats">
            <div>
              <span className="learn-hero__num">
                {totals.done}
                <small> / {totals.lessons}</small>
              </span>
              <span className="muted">уроков пройдено</span>
              <ProgressBar value={totals.done} max={totals.lessons || 1} size="sm" label="Пройдено уроков во всех курсах" />
            </div>
            <div>
              <span className="learn-hero__num">{totals.quizAvg == null ? '—' : `${totals.quizAvg}%`}</span>
              <span className="muted">{totals.quizzes ? `средний результат ${pluralize(totals.quizzes, ['теста', 'тестов', 'тестов'])}` : 'тестов пока не было'}</span>
            </div>
          </div>
        </section>
      )}

      <div className="tasks-toolbar learn-toolbar">
        <div className="search-field">
          <Search size={16} aria-hidden />
          <input className="input" type="search" placeholder="Найти курс или урок" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Поиск по курсам" />
        </div>
        <Select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Предмет" className="tasks-toolbar__subject">
          <option value="">Все предметы</option>
          {subjects.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <Segmented label="Какие курсы показать" value={show} onChange={setShow} options={SHOW} />
      </div>

      {list.length ? (
        <div className="course-grid">
          {list.map(({ course, p, mine }) => (
            <CourseCard key={course.id} course={course} progress={p} mine={mine} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={GraduationCap}
          title={content.courses.length ? 'Ничего не найдено' : 'Курсов пока нет'}
          text={
            content.courses.length
              ? 'Измените поиск или фильтры.'
              : settings.role === 'teacher'
                ? 'Создайте первый курс в кабинете преподавателя.'
                : 'Преподаватели ещё не добавили материалы. Загляните позже.'
          }
        />
      )}
    </>
  );
}

export default function Courses() {
  return (
    <ContentGate>
      <CoursesPage />
    </ContentGate>
  );
}
