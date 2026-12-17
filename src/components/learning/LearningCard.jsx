import { ArrowRight, BookOpen, CircleCheck, GraduationCap } from 'lucide-react';
import { useContent } from '../../context/ContentContext.jsx';
import { useLearning } from '../../context/LearningContext.jsx';
import { useSchedule } from '../../context/ScheduleContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { routeHref } from '../../hooks/useHashRoute.js';
import { subjectColor } from '../../utils/colors.js';
import { continuePoint, courseProgress } from '../../utils/learning.js';
import { Card } from '../ui/Card.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { Skeleton } from '../ui/Loaders.jsx';
import { ProgressBar } from '../ui/ProgressBar.jsx';

// Обучение на главной: где остановились и как идут курсы. Курсы грузятся
// отдельным файлом — главная не ждёт их и не ломается, если файла нет.
export function LearningCard() {
  const { status, content } = useContent();
  const { progress } = useLearning();
  const { settings } = useSettings();
  const schedule = useSchedule();
  if (status === 'error') return null;

  const action = (
    <a className="link" href={routeHref('courses')}>
      Все курсы <ArrowRight size={14} aria-hidden />
    </a>
  );

  if (status !== 'ready') {
    return (
      <Card title="Обучение" icon={GraduationCap} action={action}>
        <Skeleton height={56} radius={12} />
      </Card>
    );
  }

  const mine = new Set(schedule.subjects(schedule.resolveGroup(settings.group)));
  const resume = continuePoint(content, progress);
  // Сначала начатые и непройденные, затем курсы своей группы
  const list = content.courses
    .map((course) => ({ course, p: courseProgress(course, progress) }))
    .filter(({ p }) => p.total > 0)
    .sort((a, b) => Number(b.p.started && !b.p.completed) - Number(a.p.started && !a.p.completed) || Number(mine.has(b.course.subject)) - Number(mine.has(a.course.subject)) || Number(a.course.example) - Number(b.course.example))
    .slice(0, 3);

  return (
    <Card title="Обучение" icon={GraduationCap} subtitle="Уроки, тесты и задания по предметам" action={action} className="learn-card">
      {list.length ? (
        <div className="learn-card__body">
          {resume?.lesson && (
            <a className="learn-card__resume" href={routeHref('lesson', { course: resume.course.id, id: resume.lesson.id })} style={{ '--c': subjectColor(resume.course.subject) }}>
              <BookOpen size={18} aria-hidden />
              <span>
                <span className="learn-card__label">Продолжить</span>
                <span className="learn-card__title">{resume.lesson.title}</span>
                <span className="muted">{resume.course.title}</span>
              </span>
              <ArrowRight size={16} aria-hidden />
            </a>
          )}
          <ul className="learn-card__list">
            {list.map(({ course, p }) => (
              <li key={course.id}>
                <a href={routeHref('course', { id: course.id })} className="learn-card__course" style={{ '--c': subjectColor(course.subject) }}>
                  <span className="learn-card__course-title">
                    <i aria-hidden />
                    {course.title}
                  </span>
                  <ProgressBar value={p.done} max={p.total} size="sm" color={subjectColor(course.subject)} label={`Курс «${course.title}»`} />
                  <span className="learn-card__pct">
                    {p.completed && <CircleCheck size={13} aria-hidden />}
                    {p.done}/{p.total}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <EmptyState compact icon={GraduationCap} title="Курсов пока нет" text="Когда преподаватели добавят уроки, они появятся здесь." />
      )}
    </Card>
  );
}
