import { useState } from 'react';
import { Bot, CircleCheck, CircleX, ListChecks, RotateCcw, Trophy } from 'lucide-react';
import { PASS_PERCENT, gradeQuiz } from '../../utils/learning.js';
import { pluralize } from '../../utils/date.js';
import { Button } from '../ui/Button.jsx';
import { Card } from '../ui/Card.jsx';

// Тест «Проверь себя»: ответы выбираются все сразу, проверка — по кнопке,
// после неё у каждого вопроса видно правильный ответ и объяснение
export function Quiz({ quiz, saved, onResult, onAskAi, extraCount }) {
  const [answers, setAnswers] = useState(() => quiz.map(() => null));
  const [result, setResult] = useState(null);
  const answered = answers.filter((a) => a !== null).length;

  const check = () => {
    const r = gradeQuiz(quiz, answers);
    setResult(r);
    onResult(r);
  };
  const retry = () => {
    setAnswers(quiz.map(() => null));
    setResult(null);
  };

  const passed = result && result.percent >= PASS_PERCENT;
  return (
    <Card
      title="Проверь себя"
      icon={ListChecks}
      subtitle={
        saved && !result
          ? `Прошлый результат: ${saved.score} из ${saved.total}${saved.best > saved.score ? `, лучший — ${saved.best}` : ''}`
          : pluralize(quiz.length, ['вопрос', 'вопроса', 'вопросов'])
      }
      className="quiz"
    >
      <ol className="quiz__list">
        {quiz.map((q, i) => {
          const r = result?.results[i];
          return (
            <li key={q.id} className={`quiz__q ${r ? (r.ok ? 'is-ok' : 'is-wrong') : ''}`}>
              <fieldset disabled={!!result}>
                <legend className="quiz__question">
                  <span className="quiz__num">{i + 1}</span>
                  {q.q}
                </legend>
                <div className="quiz__options">
                  {q.options.map((o, j) => {
                    const chosen = answers[i] === j;
                    const state = result ? (j === q.answer ? 'correct' : chosen ? 'wrong' : '') : chosen ? 'chosen' : '';
                    return (
                      <label key={j} className={`quiz__option ${state ? `is-${state}` : ''}`}>
                        <input
                          type="radio"
                          name={`quiz-${q.id}`}
                          checked={chosen}
                          onChange={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))}
                        />
                        <span>{o}</span>
                        {result && j === q.answer && <CircleCheck size={16} aria-label="Правильный ответ" />}
                        {result && chosen && j !== q.answer && <CircleX size={16} aria-label="Ваш ответ — неверно" />}
                      </label>
                    );
                  })}
                </div>
                {r && (
                  <p className="quiz__explain">
                    <strong>{r.ok ? 'Верно.' : r.chosen === null ? 'Нет ответа.' : 'Неверно.'}</strong> {q.explain}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>

      {result ? (
        <div className={`quiz__result ${passed ? 'is-pass' : 'is-fail'}`} role="status">
          <div className="quiz__score">
            {passed ? <Trophy size={20} aria-hidden /> : <RotateCcw size={20} aria-hidden />}
            <div>
              <p className="quiz__score-title">
                {result.score} из {result.total} · {result.percent}%
              </p>
              <p className="muted">
                {passed
                  ? 'Тема понята. Можно отметить урок пройденным и идти дальше.'
                  : `Для уверенного понимания нужно от ${PASS_PERCENT}%. Перечитайте объяснения выше${extraCount ? ', загляните в дополнительные темы' : ''} или разберите вопросы с ИИ-помощником.`}
              </p>
            </div>
          </div>
          <div className="quiz__actions">
            <Button icon={RotateCcw} onClick={retry}>Пройти ещё раз</Button>
            {!passed && onAskAi && (
              <Button variant="primary" icon={Bot} onClick={onAskAi}>Разобрать с ИИ</Button>
            )}
          </div>
        </div>
      ) : (
        <div className="quiz__actions">
          <span className="muted">
            Отвечено {answered} из {quiz.length}
          </span>
          <Button variant="primary" onClick={check} disabled={!answered}>
            Проверить ответы
          </Button>
        </div>
      )}
    </Card>
  );
}
