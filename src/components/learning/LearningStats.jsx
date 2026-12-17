import { useContent } from '../../context/ContentContext.jsx';
import { useLearning } from '../../context/LearningContext.jsx';
import { subjectColor } from '../../utils/colors.js';
import { pluralize } from '../../utils/date.js';
import { PASS_PERCENT, courseProgress, learningTotals } from '../../utils/learning.js';
import { ChartCard } from '../charts/ChartCard.jsx';
import { MeterList } from '../charts/MeterList.jsx';

// Статистика обучения: прогресс по курсам и результаты тестов.
// Пока курсы не загрузились или их нет — раздела просто нет.
export function LearningStats() {
  const { status, content } = useContent();
  const { progress } = useLearning();
  if (status !== 'ready') return null;

  const rows = content.courses.map((c) => ({ course: c, p: courseProgress(c, progress) })).filter(({ p }) => p.total > 0);
  if (!rows.length) return null;
  const totals = learningTotals(content, progress);
  const started = rows.filter(({ p }) => p.started);
  const shown = started.length ? started : rows;
  const quizzes = rows.filter(({ p }) => p.quizAvg != null);

  return (
    <>
      <h2 className="section-heading">Обучение</h2>
      <div className="stats-cols">
        <ChartCard
          title="Пройдено уроков по курсам"
          subtitle={`${totals.done} из ${pluralize(totals.lessons, ['урока', 'уроков', 'уроков'])} · ${started.length ? `начато курсов: ${started.length}` : 'курсы ещё не начаты'}`}
          className="stats-cols__wide"
          table={{
            columns: ['Курс', 'Пройдено', 'Уроков', 'Заданий выполнено'],
            rows: shown.map(({ course, p }) => [course.title, p.done, p.total, `${p.assignmentsDone} из ${course.assignments.length}`]),
          }}
        >
          <MeterList
            rows={shown.map(({ course, p }) => ({
              name: course.title,
              dot: subjectColor(course.subject),
              value: p.done,
              max: p.total,
              color: subjectColor(course.subject),
              figure: `${p.done} из ${p.total}`,
            }))}
          />
        </ChartCard>

        <ChartCard
          title="Результаты тестов"
          subtitle={quizzes.length ? `Средний результат по курсу · засчитывается от ${PASS_PERCENT}%` : 'Тесты ещё не пройдены'}
          className="stats-cols__wide"
          table={quizzes.length ? { columns: ['Курс', 'Средний результат'], rows: quizzes.map(({ course, p }) => [course.title, `${p.quizAvg}%`]) } : null}
        >
          <MeterList
            emptyText="Пройдите тест в конце урока — здесь появится средний результат по каждому курсу."
            rows={quizzes.map(({ course, p }) => ({
              name: course.title,
              dot: subjectColor(course.subject),
              value: p.quizAvg,
              max: 100,
              color: p.quizAvg >= PASS_PERCENT ? 'var(--success)' : 'var(--warning)',
              figure: `${p.quizAvg}%`,
            }))}
          />
        </ChartCard>
      </div>
    </>
  );
}
