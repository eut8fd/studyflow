import { ArrowRight, BookOpen, CircleCheck, ClipboardList, Clock, Lightbulb } from 'lucide-react';
import { routeHref } from '../../hooks/useHashRoute.js';
import { subjectColor } from '../../utils/colors.js';
import { courseStats } from '../../utils/content.js';
import { formatDuration, pluralize } from '../../utils/date.js';
import { plainText } from '../../utils/markdown.js';
import { Badge } from '../ui/Badge.jsx';
import { ProgressBar } from '../ui/ProgressBar.jsx';

// Буквы-обложка предмета: «Математика» → «Ма», «UI/UX-дизайн» → «UI»
function monogram(subject) {
  const words = subject.split(/[\s/-]+/).filter(Boolean);
  if (words.length > 1 && words[0].length <= 3) return words[0].slice(0, 2);
  return subject.slice(0, 2);
}

export function CourseCard({ course, progress, mine }) {
  const color = subjectColor(course.subject);
  const s = courseStats(course);
  const label = progress.completed ? 'Пройден' : progress.started ? 'Продолжить' : 'Начать';
  return (
    <a className="course-card" href={routeHref('course', { id: course.id })} style={{ '--c': color }}>
      <div className="course-card__cover" aria-hidden>
        <span className="course-card__mono">{monogram(course.subject)}</span>
      </div>
      <div className="course-card__body">
        <div className="course-card__tags">
          <span className="course-card__subject">{course.subject}</span>
          {mine && <Badge tone="accent">Ваша группа</Badge>}
          {course.example && <Badge>Пример</Badge>}
        </div>
        <h3 className="course-card__title">{course.title}</h3>
        {course.description && <p className="course-card__desc">{plainText(course.description, 160)}</p>}
        <ul className="course-card__meta">
          <li>
            <BookOpen size={14} aria-hidden />
            {pluralize(s.lessons, ['урок', 'урока', 'уроков'])}
          </li>
          {s.extras > 0 && (
            <li>
              <Lightbulb size={14} aria-hidden />
              {pluralize(s.extras, ['доп. тема', 'доп. темы', 'доп. тем'])}
            </li>
          )}
          {s.assignments > 0 && (
            <li>
              <ClipboardList size={14} aria-hidden />
              {pluralize(s.assignments, ['задание', 'задания', 'заданий'])}
            </li>
          )}
          {s.minutes > 0 && (
            <li>
              <Clock size={14} aria-hidden />
              {formatDuration(s.minutes)}
            </li>
          )}
        </ul>
        <div className="course-card__foot">
          {progress.total > 0 ? (
            <div className="course-card__progress">
              <ProgressBar value={progress.done} max={progress.total} size="sm" label={`Пройдено уроков курса «${course.title}»`} color={color} />
              <span className="course-card__pct">
                {progress.completed ? <CircleCheck size={14} aria-hidden /> : null}
                {progress.done} из {progress.total}
              </span>
            </div>
          ) : (
            <span className="muted">Уроки скоро появятся</span>
          )}
          <span className="course-card__go">
            {label}
            <ArrowRight size={14} aria-hidden />
          </span>
        </div>
      </div>
    </a>
  );
}
