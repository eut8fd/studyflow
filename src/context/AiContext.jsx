import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { buildSystemPrompt, describeError, echoContent, normalizeAiState, replyText, startReply } from '../utils/ai.js';
import { KEYS } from '../utils/storage.js';
import { useToast } from './ToastContext.jsx';

const AiCtx = createContext(null);
const EMPTY = { apiKey: '' };
let seq = 0;
const mid = () => `m${Date.now().toString(36)}${(seq += 1)}`;

const EMPTY_CHAT = { context: null, system: null, messages: [] };

// Диалог живёт, пока открыта вкладка: переход между разделами его не
// сбрасывает, а после перезагрузки страницы он не восстанавливается —
// переписка с помощником не копится в браузере.
export function AiProvider({ children }) {
  const toast = useToast();
  const [ai, setAi] = useLocalStorage(KEYS.ai, EMPTY, {
    normalize: normalizeAiState,
    onError: (msg) => toast.error('Ключ не сохранён', { text: msg }),
  });
  const [chat, setChat] = useState(EMPTY_CHAT);
  const [busy, setBusy] = useState(false);
  const streamRef = useRef(null);

  const patchMessage = useCallback((id, patch) => {
    setChat((c) => ({ ...c, messages: c.messages.map((m) => (m.id === id ? { ...m, ...(typeof patch === 'function' ? patch(m) : patch) } : m)) }));
  }, []);

  const startChat = useCallback((context = null) => {
    streamRef.current?.abort();
    setChat({ ...EMPTY_CHAT, context });
  }, []);

  const send = useCallback(
    async (question, { group } = {}) => {
      const textValue = question.trim();
      if (!textValue || busy || !ai.apiKey) return;
      const system = chat.system || buildSystemPrompt({ group, context: chat.context });
      // История для модели: только удачные ответы целиком, как их вернул API.
      // Неудачные и остановленные шаги в неё не попадают.
      const history = [];
      for (const m of chat.messages) {
        // Пропуск — неудачный шаг целиком: и вопрос, и пустой или оборванный ответ
        if (m.skip || (m.role === 'assistant' && !m.content)) continue;
        history.push(m.role === 'user' ? { role: 'user', content: m.text } : { role: 'assistant', content: m.content });
      }
      history.push({ role: 'user', content: textValue });

      const userMsg = { id: mid(), role: 'user', text: textValue };
      const botMsg = { id: mid(), role: 'assistant', text: '', status: 'streaming', content: null };
      setChat((c) => ({ ...c, system, messages: [...c.messages, userMsg, botMsg] }));
      setBusy(true);

      // Текст приходит кусочками: копим и обновляем экран не чаще кадра
      let buffer = '';
      let frame = 0;
      const paint = () => {
        frame = 0;
        patchMessage(botMsg.id, { text: buffer });
      };
      let SDK = null;
      const fail = (patch) => {
        patchMessage(botMsg.id, { ...patch, skip: true });
        patchMessage(userMsg.id, { skip: true });
      };
      try {
        const { stream, Anthropic } = await startReply({ apiKey: ai.apiKey, system, messages: history });
        SDK = Anthropic;
        streamRef.current = stream;
        stream.on('text', (delta) => {
          buffer += delta;
          if (!frame) frame = requestAnimationFrame(paint);
        });
        const message = await stream.finalMessage();
        cancelAnimationFrame(frame);
        if (message.stop_reason === 'refusal') {
          // Частичный ответ при отказе не считается ответом
          fail({ text: '', status: 'refused', notice: 'Помощник не может ответить на этот запрос. Попробуйте переформулировать вопрос или спросите преподавателя.' });
        } else {
          const notice =
            message.stop_reason === 'max_tokens'
              ? 'Ответ получился слишком длинным и обрезан. Попросите продолжить.'
              : message.stop_reason === 'model_context_window_exceeded'
                ? 'Диалог стал слишком длинным. Начните новый диалог.'
                : null;
          patchMessage(botMsg.id, { text: replyText(message.content), content: echoContent(message.content), status: 'done', notice });
        }
      } catch (e) {
        cancelAnimationFrame(frame);
        const err = describeError(e, SDK);
        if (err.stopped) fail({ text: buffer, status: 'stopped', notice: 'Ответ остановлен' });
        else fail({ text: buffer, status: 'error', notice: err.text, keyProblem: !!err.key, canRetry: !!err.retry, question: textValue });
      } finally {
        streamRef.current = null;
        setBusy(false);
      }
    },
    [ai.apiKey, busy, chat, patchMessage],
  );

  const value = useMemo(
    () => ({
      apiKey: ai.apiKey,
      setApiKey: (apiKey) => setAi(normalizeAiState({ apiKey })),
      clearApiKey: () => setAi(EMPTY),
      chat,
      busy,
      send,
      stop: () => streamRef.current?.abort(),
      startChat,
    }),
    [ai.apiKey, setAi, chat, busy, send, startChat],
  );
  return <AiCtx.Provider value={value}>{children}</AiCtx.Provider>;
}

export function useAi() {
  return useContext(AiCtx);
}
