import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Bot, CircleCheck, Clock, ExternalLink, Lightbulb, Link2, Pencil, SearchX } from 'lucide-react';
import { useAi } from '../context/AiContext.jsx';
import { useContent } from '../context/ContentContext.jsx';
import { useLearning } from '../context/LearningContext.jsx';
import { useNavigation } from '../context/NavigationContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { routeHref } from '../hooks/useHashRoute.js';
import { lessonContext } from '../utils/ai.js';
import { subjectColor } from '../utils/colors.js';
import { extraLessons, findCourse, locateLesson } from '../utils/content.js';
import { formatDuration } from '../utils/date.js';
import { PASS_PERCENT, courseProgress, lessonState } from '../utils/learning.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { ContentGate } from '../components/learning/ContentGate.jsx';
import { Markdown } from '../components/learning/Markdown.jsx';
import { Quiz } from '../components/learning/Quiz.jsx';
import { VideoEmbed } from '../components/learning/VideoEmbed.jsx';
import { LessonRow } from '../components/learning/LessonRow.jsx';

function LessonPage({ params }) {
  const { content } = useContent();
  const { progress, setLessonDone, saveQuiz, touchLesson } = useLearning();
  const { settings } = useSettings();
  const { navigate } = useNavigation();
  const toast = useToast();
  const ai = useAi();
  const course = findCourse(content, params.course);
  const loc = course ? locateLesson(course, params.id) : null;

  // Запоминаем последний открытый урок — для «Продолжить обучение»
  useEffect(() => {
    if (loc) touchLesson(course.id, loc.lesson.id);
  }, [course?.id, loc?.lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!course || !loc) {
    return (
      <EmptyState
        icon={SearchX}
        title="Урок не найден"
        text="Возможно, преподаватель удалил или переместил его."
        action={
          <Button variant="primary" icon={ArrowLeft} onClick={() => navigate(course ? 'course' : 'courses', course ? { id: course.id } : undefined)}>
            {course ? 'К курсу' : 'Все курсы'}
          </Button>
        }
      />
    );
  }

  const { lesson, prev, next } = loc;
  const color = subjectColor(course.subject);
  const st = lessonState(progress, course.id, lesson.id);
  const done = !!st?.done;
  const p = courseProgress(course, progress);
  const extras = extraLessons(course).filter((l) => l.id !== lesson.id);
  const isExtra = lesson.kind === 'extra';
  const outline = course.modules.flatMap((m) => m.lessons.filter((l) => l.kind === lesson.kind).map((l) => ({ ...l, moduleTitle: m.title })));

  const askAi = () => {
    ai.startChat(lessonContext(course, lesson));
    navigate('assistant');
  };

  const complete = () => {
    setLessonDone(course.id, lesson.id, !done);
    if (!done) {
      toast.success(isExtra ? 'Тема изучена' : 'Урок пройден', { text: next ? `Дальше: ${next.title}` : 'Это был последний урок в списке' });
    }
  };

  const onQuiz = (r) => {
    saveQuiz(course.id, lesson.id, r);
    if (r.percent >= PASS_PERCENT && !done) {
      setLessonDone(course.id, lesson.id, true);
      toast.success('Тест пройден — урок отмечен', { text: `${r.score} из ${r.total} правильных ответов` });
    }
  };

  return (
    <>
      <nav className="crumbs" aria-label="Навигация">
        <a href={routeHref('courses')}>Курсы</a>
        <span aria-hidden>/</span>
        <a href={routeHref('course', { id: course.id })}>{course.title}</a>
        <span aria-hidden>/</span>
        <span>{lesson.moduleTitle}</span>
      </nav>

      <div className="lesson-layout">
        <article className="study-lesson" style={{ '--c': color }}>
          <header className="study-lesson__head">
            <div className="study-lesson__tags">
              <Badge tone={isExtra ? 'warning' : 'accent'} icon={isExtra ? Lightbulb : undefined}>
                {isExtra ? 'Дополнительная тема' : `Урок ${loc.index + 1} из ${loc.count}`}
              </Badge>
              {lesson.duration > 0 && (
                <span className="info-chip">
                  <Clock size={13} aria-hidden />
                  {formatDuration(lesson.duration)}
                </span>
              )}
              {done && (
                <Badge tone="success" icon={CircleCheck}>
                  Пройден
                </Badge>
              )}
            </div>
            <h1>{lesson.title}</h1>
            {lesson.summary && <p className="study-lesson__summary">{lesson.summary}</p>}
            {settings.role === 'teacher' && (
              <Button size="sm" variant="ghost" icon={Pencil} onClick={() => navigate('teacher-lesson', { course: course.id, id: lesson.id })}>
                Редактировать урок
              </Button>
            )}
          </header>

          {lesson.video && <VideoEmbed url={lesson.video} title={lesson.title} />}

          {lesson.body ? (
            <Markdown text={lesson.body} className="study-lesson__body card" />
          ) : (
            <p className="note">Текст урока ещё не добавлен.</p>
          )}

          {lesson.links.length > 0 && (
            <section className="card study-lesson__links">
              <h2 className="card__title">
                <Link2 size={16} aria-hidden className="card__title-icon" />
                Материалы
              </h2>
              <ul>
                {lesson.links.map((k) => (
                  <li key={k.url}>
                    <a href={k.url} target="_blank" rel="noreferrer noopener" className="material-link">
                      <span>{k.title}</span>
                      <span className="muted">{new URL(k.url).hostname}</span>
                      <ExternalLink size={14} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="ask-ai">
            <Bot size={20} aria-hidden />
            <div>
              <p className="ask-ai__title">Что-то непонятно?</p>
              <p className="muted">ИИ-помощник объяснит тему другими словами и подскажет, не решая задания за вас.</p>
            </div>
            <Button icon={Bot} onClick={askAi}>
              Спросить ИИ
            </Button>
          </div>

          {lesson.quiz.length > 0 && <Quiz quiz={lesson.quiz} saved={st?.quiz} onResult={onQuiz} onAskAi={askAi} extraCount={extras.length} />}

          {extras.length > 0 && !isExtra && st?.quiz && Math.round((st.quiz.score / st.quiz.total) * 100) < PASS_PERCENT && (
            <section className="card">
              <h2 className="card__title">
                <Lightbulb size={16} aria-hidden className="card__title-icon" />
                Поможет разобраться
              </h2>
              <ul className="lesson-list">
                {extras.slice(0, 4).map((l) => (
                  <LessonRow key={l.id} course={course} lesson={l} progress={progress} />
                ))}
              </ul>
            </section>
          )}

          <footer className="study-lesson__foot">
            <Button variant={done ? 'secondary' : 'primary'} icon={CircleCheck} onClick={complete} aria-pressed={done}>
              {done ? 'Пройден · отменить' : isExtra ? 'Тема изучена' : 'Отметить пройденным'}
            </Button>
            <div className="study-lesson__nav">
              {prev && (
                <Button icon={ArrowLeft} onClick={() => navigate('lesson', { course: course.id, id: prev.id })} title={prev.title}>
                  Назад
                </Button>
              )}
              {next ? (
                <Button variant={done ? 'primary' : 'secondary'} iconRight={ArrowRight} onClick={() => navigate('lesson', { course: course.id, id: next.id })} title={next.title}>
                  Дальше
                </Button>
              ) : (
                <Button iconRight={ArrowRight} onClick={() => navigate('course', { id: course.id })}>
                  К курсу
                </Button>
              )}
            </div>
          </footer>
        </article>

        <aside className="lesson-aside card">
          <div className="lesson-aside__head">
            <a href={routeHref('course', { id: course.id })} className="lesson-aside__course">
              {course.title}
            </a>
            {!isExtra && (
              <>
                <ProgressBar value={p.done} max={p.total || 1} size="sm" label="Прогресс курса" color={color} />
                <span className="muted">
                  Пройдено {p.done} из {p.total}
                </span>
              </>
            )}
          </div>
          <ol className="outline">
            {outline.map((l) => {
              const ls = lessonState(progress, course.id, l.id);
              const current = l.id === lesson.id;
              return (
                <li key={l.id}>
                  <a href={routeHref('lesson', { course: course.id, id: l.id })} className={`outline__item ${current ? 'is-current' : ''} ${ls?.done ? 'is-done' : ''}`} aria-current={current ? 'page' : undefined}>
                    {ls?.done ? <CircleCheck size={15} aria-hidden /> : <span className="outline__dot" aria-hidden />}
                    <span>{l.title}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </>
  );
}

export default function Lesson({ params }) {
  return (
    <ContentGate>
      <LessonPage params={params} />
    </ContentGate>
  );
}
