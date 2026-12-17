import { Circle, CircleCheck, Clock, Lightbulb, ListChecks } from 'lucide-react';
import { routeHref } from '../../hooks/useHashRoute.js';
import { formatDuration } from '../../utils/date.js';
import { PASS_PERCENT, lessonState, quizPercent } from '../../utils/learning.js';

// Строка урока в программе курса: статус, название, тест и длительность
export function LessonRow({ course, lesson, progress, index }) {
  const st = lessonState(progress, course.id, lesson.id);
  const pct = quizPercent(st?.quiz);
  return (
    <li>
      <a className={`lesson-row ${st?.done ? 'is-done' : ''}`} href={routeHref('lesson', { course: course.id, id: lesson.id })}>
        <span className="lesson-row__status" aria-hidden>
          {st?.done ? <CircleCheck size={18} /> : lesson.kind === 'extra' ? <Lightbulb size={18} /> : <Circle size={18} />}
        </span>
        <span className="lesson-row__text">
          <span className="lesson-row__title">
            {index != null && <span className="lesson-row__num">{index}.</span>}
            {lesson.title}
          </span>
          {lesson.summary && <span className="lesson-row__summary">{lesson.summary}</span>}
        </span>
        <span className="lesson-row__meta">
          {lesson.quiz.length > 0 && (
            <span className={`lesson-row__quiz ${pct != null ? (pct >= PASS_PERCENT ? 'is-pass' : 'is-fail') : ''}`} title="Тест к уроку">
              <ListChecks size={14} aria-hidden />
              {pct != null ? `${pct}%` : 'тест'}
            </span>
          )}
          {lesson.duration > 0 && (
            <span>
              <Clock size={14} aria-hidden />
              {formatDuration(lesson.duration)}
            </span>
          )}
          <span className="sr-only">{st?.done ? 'пройден' : 'не пройден'}</span>
        </span>
      </a>
    </li>
  );
}
