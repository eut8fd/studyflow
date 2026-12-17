import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Bot, BookOpen, ClipboardList, KeyRound, MessageSquarePlus, RotateCcw, Sparkles, Square, TriangleAlert, X } from 'lucide-react';
import { useAi } from '../context/AiContext.jsx';
import { useContent } from '../context/ContentContext.jsx';
import { useSchedule } from '../context/ScheduleContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { MAX_QUESTION, contextLabel, courseContext } from '../utils/ai.js';
import { mainLessons } from '../utils/content.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Select } from '../components/ui/Field.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { AiKeyForm } from '../components/learning/AiKeyForm.jsx';
import { Markdown } from '../components/learning/Markdown.jsx';

// Быстрые вопросы: с многоточием — подставляются в поле, чтобы дописать
const PROMPTS = {
  lesson: ['Объясни эту тему проще', 'Приведи пример из жизни', 'Задай мне 3 вопроса для самопроверки', 'Какие ошибки здесь делают чаще всего?'],
  assignment: ['С чего начать это задание?', 'Дай одну подсказку', 'Проверь мой ход решения: …'],
  course: ['Расскажи коротко, о чём этот курс', 'Составь план повторения на неделю', 'Какие темы курса самые важные?'],
  none: ['Объясни простыми словами: …', 'Как лучше готовиться к контрольной?', 'Помоги составить план учёбы на неделю'],
};

const CONTEXT_ICON = { lesson: BookOpen, assignment: ClipboardList, course: Sparkles };

function Message({ m, onRetry, onKey }) {
  if (m.role === 'user') {
    return (
      <div className="msg msg--user">
        <p>{m.text}</p>
      </div>
    );
  }
  const waiting = m.status === 'streaming' && !m.text;
  return (
    <div className={`msg msg--bot ${m.status === 'error' || m.status === 'refused' ? 'msg--problem' : ''}`}>
      <span className="msg__avatar" aria-hidden>
        <Bot size={16} />
      </span>
      <div className="msg__body">
        {waiting ? (
          <p className="msg__typing" role="status">
            <span />
            <span />
            <span />
            Думает…
          </p>
        ) : (
          m.text && <Markdown text={m.text} />
        )}
        {m.notice && (
          <div className={`msg__notice ${m.status === 'done' || m.status === 'stopped' ? '' : 'is-error'}`} role={m.status === 'error' ? 'alert' : undefined}>
            {m.status !== 'done' && m.status !== 'stopped' && <TriangleAlert size={15} aria-hidden />}
            <span>{m.notice}</span>
            {m.canRetry && (
              <Button size="sm" icon={RotateCcw} onClick={() => onRetry(m.question)}>
                Повторить
              </Button>
            )}
            {m.keyProblem && (
              <Button size="sm" icon={KeyRound} onClick={onKey}>
                Ключ API
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Assistant() {
  const ai = useAi();
  const { content } = useContent();
  const { settings } = useSettings();
  const schedule = useSchedule();
  const [text, setText] = useState('');
  const [keyOpen, setKeyOpen] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const group = schedule.resolveGroup(settings.group);
  const { chat, busy } = ai;
  const kind = chat.context?.kind || 'none';
  const CtxIcon = CONTEXT_ICON[kind];

  // Новый текст ответа — прокручиваем вниз, если человек и так внизу
  const last = chat.messages[chat.messages.length - 1];
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (nearBottom || last?.role === 'user') el.scrollTop = el.scrollHeight;
  }, [chat.messages.length, last?.text, last?.role]);

  const send = (q = text) => {
    const v = q.trim();
    if (!v || busy) return;
    if (v.includes('…') && v.endsWith('…')) {
      setText(v.slice(0, -1));
      inputRef.current?.focus();
      return;
    }
    ai.send(v, { group });
    setText('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  // Тема диалога без урока: можно выбрать курс целиком
  const pickCourse = (id) => {
    const c = content?.courses.find((x) => x.id === id);
    ai.startChat(c ? courseContext(c, mainLessons(c)) : null);
  };

  if (!ai.apiKey) {
    return (
      <>
        <PageHeader title="ИИ-помощник" subtitle="Объясняет темы простыми словами и подсказывает по заданиям, не решая их за вас" />
        <div className="assistant-setup">
          <Card title="Подключите помощника" icon={KeyRound} subtitle="Один раз в этом браузере">
            <p className="muted">
              Помощник работает на модели Claude от Anthropic. У сайта нет своего сервера, поэтому запросы идут напрямую в Anthropic с вашим личным ключом API.
            </p>
            <AiKeyForm />
          </Card>
          <Card title="Что умеет помощник" icon={Sparkles}>
            <ul className="assistant-features">
              <li>Объясняет непонятную тему урока другими словами и на примерах.</li>
              <li>Даёт подсказки к заданиям по шагам — без готовых ответов.</li>
              <li>Проверяет ваш ход решения и показывает, где ошибка.</li>
              <li>Задаёт вопросы для самопроверки перед контрольной.</li>
            </ul>
            <p className="muted">Открыть помощника можно из любого урока или задания — он сразу будет знать, о чём речь.</p>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="ИИ-помощник"
        subtitle="Объясняет темы и подсказывает по заданиям. Ответы могут содержать ошибки — важное проверяйте с преподавателем."
        actions={
          <>
            <Button icon={KeyRound} onClick={() => setKeyOpen(true)}>
              Ключ API
            </Button>
            <Button icon={MessageSquarePlus} onClick={() => ai.startChat(null)} disabled={!chat.messages.length && !chat.context}>
              Новый диалог
            </Button>
          </>
        }
      />

      <section className="chat card">
        <header className="chat__context">
          {chat.context ? (
            <span className="chat__chip">
              {CtxIcon && <CtxIcon size={14} aria-hidden />}
              <span>{contextLabel(chat.context)}</span>
              <button type="button" onClick={() => ai.startChat(null)} aria-label="Убрать тему и начать новый диалог" title="Начать новый диалог без темы">
                <X size={13} aria-hidden />
              </button>
            </span>
          ) : (
            <Select value="" onChange={(e) => pickCourse(e.target.value)} aria-label="Тема диалога" className="chat__topic" disabled={busy}>
              <option value="">Тема: любой вопрос по учёбе</option>
              {(content?.courses || []).map((c) => (
                <option key={c.id} value={c.id}>
                  Курс: {c.title}
                </option>
              ))}
            </Select>
          )}
          <span className="chat__model muted">Claude</span>
        </header>

        <div className="chat__list" ref={listRef} aria-live="polite">
          {chat.messages.length === 0 ? (
            <div className="chat__empty">
              <span className="chat__empty-icon" aria-hidden>
                <Bot size={24} />
              </span>
              <p className="chat__empty-title">{chat.context ? 'Задайте вопрос по теме' : 'Чем помочь с учёбой?'}</p>
              <div className="chat__prompts">
                {PROMPTS[kind].map((p) => (
                  <button key={p} type="button" className="chip chat__prompt" onClick={() => send(p)}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chat.messages.map((m) => <Message key={m.id} m={m} onRetry={(q) => send(q)} onKey={() => setKeyOpen(true)} />)
          )}
        </div>

        <form
          className="chat__composer"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            ref={inputRef}
            className="input chat__input"
            rows={1}
            value={text}
            maxLength={MAX_QUESTION}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Спросите о теме, задании или попросите проверить решение…"
            aria-label="Вопрос помощнику"
          />
          {busy ? (
            <Button variant="secondary" icon={Square} onClick={ai.stop} aria-label="Остановить ответ" title="Остановить ответ" />
          ) : (
            <Button type="submit" variant="primary" icon={ArrowUp} disabled={!text.trim()} aria-label="Отправить" title="Отправить (Enter)" />
          )}
        </form>
      </section>

      <Modal open={keyOpen} onClose={() => setKeyOpen(false)} title="Ключ API" description="Ключ нужен, чтобы помощник мог обращаться к Claude" size="sm">
        <AiKeyForm compact />
      </Modal>
    </>
  );
}
