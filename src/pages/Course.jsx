import { useState } from 'react';
import { ArrowLeft, ArrowRight, Bot, BookOpen, ClipboardList, Clock, Lightbulb, ListChecks, Pencil, SearchX, User } from 'lucide-react';
import { useAi } from '../context/AiContext.jsx';
import { useContent } from '../context/ContentContext.jsx';
import { useLearning } from '../context/LearningContext.jsx';
import { useNavigation } from '../context/NavigationContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { routeHref } from '../hooks/useHashRoute.js';
import { assignmentContext, courseContext } from '../utils/ai.js';
import { subjectColor } from '../utils/colors.js';
import { allLessons, courseStats, extraLessons, findCourse, mainLessons } from '../utils/content.js';
import { formatDuration, pluralize } from '../utils/date.js';
import { courseProgress, lessonState } from '../utils/learning.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { Segmented } from '../components/ui/Segmented.jsx';
import { AssignmentCard } from '../components/learning/AssignmentCard.jsx';
import { LessonRow } from '../components/learning/LessonRow.jsx';
import { ContentGate } from '../components/learning/ContentGate.jsx';
import { Markdown } from '../components/learning/Markdown.jsx';

function CoursePage({ params }) {
  const { content, viewingDraft } = useContent();
  const { progress } = useLearning();
  const { settings } = useSettings();
  const { navigate } = useNavigation();
  const ai = useAi();
  const course = findCourse(content, params.id);
  const [tab, setTab] = useState(['program', 'tasks', 'extra'].includes(params.tab) ? params.tab : 'program');

  if (!course) {
    return (
      <EmptyState
        icon={SearchX}
        title="Курс не найден"
        text="Возможно, его удалили или переименовали. Посмотрите список всех курсов."
        action={
          <Button variant="primary" icon={ArrowLeft} onClick={() => navigate('courses')}>
            Все курсы
          </Button>
        }
      />
    );
  }

  const color = subjectColor(course.subject);
  const s = courseStats(course);
  const p = courseProgress(course, progress);
  const main = mainLessons(course);
  const extras = extraLessons(course);
  const lessonsById = Object.fromEntries(allLessons(course).map((l) => [l.id, l]));
  const startLesson = p.next || main[0] || extras[0];
  let n = 0;

  const askAi = (context) => {
    ai.startChat(context);
    navigate('assistant');
  };

  return (
    <>
      <a className="back-link" href={routeHref('courses')}>
        <ArrowLeft size={15} aria-hidden />
        Все курсы
      </a>

      <section className="course-hero" style={{ '--c': color }}>
        <div className="course-hero__main">
          <div className="course-card__tags">
            <span className="course-card__subject">{course.subject}</span>
            {course.example && <Badge>Пример</Badge>}
            {viewingDraft && <Badge tone="accent">Черновик</Badge>}
          </div>
          <h1>{course.title}</h1>
          {course.description && <Markdown text={course.description} className="course-hero__desc" />}
          <ul className="course-card__meta">
            {course.teacher && (
              <li>
                <User size={14} aria-hidden />
                {course.teacher}
              </li>
            )}
            <li>
              <BookOpen size={14} aria-hidden />
              {pluralize(s.lessons, ['урок', 'урока', 'уроков'])}
            </li>
            {s.extras > 0 && (
              <li>
                <Lightbulb size={14} aria-hidden />
                {pluralize(s.extras, ['дополнительная тема', 'дополнительные темы', 'дополнительных тем'])}
              </li>
            )}
            {s.quizzes > 0 && (
              <li>
                <ListChecks size={14} aria-hidden />
                {pluralize(s.quizzes, ['тест', 'теста', 'тестов'])}
              </li>
            )}
            {s.minutes > 0 && (
              <li>
                <Clock size={14} aria-hidden />
                около {formatDuration(s.minutes)}
              </li>
            )}
          </ul>
        </div>
        <aside className="course-hero__side">
          <p className="course-hero__pct">{p.percent}%</p>
          <p className="muted">
            {p.total ? `пройдено ${p.done} из ${pluralize(p.total, ['урока', 'уроков', 'уроков'])}` : 'уроков пока нет'}
          </p>
          <ProgressBar value={p.done} max={p.total || 1} label="Прогресс курса" color={color} />
          {p.quizAvg != null && <p className="muted">Средний результат тестов: {p.quizAvg}%</p>}
          <div className="course-hero__actions">
            {startLesson && (
              <Button variant="primary" iconRight={ArrowRight} onClick={() => navigate('lesson', { course: course.id, id: startLesson.id })}>
                {p.completed ? 'Повторить курс' : p.started ? 'Продолжить' : 'Начать курс'}
              </Button>
            )}
            <Button icon={Bot} onClick={() => askAi(courseContext(course, main))}>
              Вопрос ИИ по курсу
            </Button>
            {settings.role === 'teacher' && (
              <Button variant="ghost" icon={Pencil} onClick={() => navigate('teacher-course', { id: course.id })}>
                Редактировать
              </Button>
            )}
          </div>
        </aside>
      </section>

      <Segmented
        label="Раздел курса"
        value={tab}
        onChange={setTab}
        className="course-tabs"
        options={[
          { value: 'program', label: 'Программа', icon: BookOpen, count: s.lessons },
          { value: 'tasks', label: 'Задания', icon: ClipboardList, count: s.assignments },
          { value: 'extra', label: 'Дополнительно', icon: Lightbulb, count: s.extras },
        ]}
      />

      {tab === 'program' &&
        (main.length ? (
          <div className="modules">
            {course.modules.map((m) => {
              const lessons = m.lessons.filter((l) => l.kind === 'lesson');
              if (!lessons.length) return null;
              const done = lessons.filter((l) => lessonState(progress, course.id, l.id)?.done).length;
              return (
                <section key={m.id} className="card module">
                  <header className="module__head">
                    <h2>{m.title}</h2>
                    <span className="muted">
                      {done} из {lessons.length}
                    </span>
                  </header>
                  <ol className="lesson-list">
                    {lessons.map((l) => (
                      <LessonRow key={l.id} course={course} lesson={l} progress={progress} index={(n += 1)} />
                    ))}
                  </ol>
                </section>
              );
            })}
          </div>
        ) : (
          <EmptyState icon={BookOpen} title="Уроков пока нет" text="Преподаватель ещё не добавил уроки в этот курс." />
        ))}

      {tab === 'tasks' &&
        (course.assignments.length ? (
          <div className="assignments">
            {course.assignments.map((a) => (
              <AssignmentCard key={a.id} course={course} assignment={a} lesson={lessonsById[a.lessonId]} onAskAi={() => askAi(assignmentContext(course, a))} />
            ))}
          </div>
        ) : (
          <EmptyState icon={ClipboardList} title="Заданий пока нет" text="Когда преподаватель добавит задания, они появятся здесь вместе с подсказками." />
        ))}

      {tab === 'extra' &&
        (extras.length ? (
          <section className="card module">
            <p className="muted module__intro">Если тема урока осталась непонятной — здесь разобраны основы и смежные вопросы. В прогресс курса не входят.</p>
            <ul className="lesson-list">
              {extras.map((l) => (
                <LessonRow key={l.id} course={course} lesson={l} progress={progress} />
              ))}
            </ul>
          </section>
        ) : (
          <EmptyState icon={Lightbulb} title="Дополнительных тем нет" text="Если что-то непонятно — спросите ИИ-помощника или преподавателя." />
        ))}
    </>
  );
}

export default function Course({ params }) {
  return (
    <ContentGate>
      <CoursePage params={params} />
    </ContentGate>
  );
}
