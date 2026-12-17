import { useState } from 'react';
import { ExternalLink, Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { useAi } from '../../context/AiContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { KEY_PAGE, looksLikeKey, maskKey } from '../../utils/ai.js';
import { Button } from '../ui/Button.jsx';
import { Field } from '../ui/Field.jsx';

// Подключение помощника: у сайта нет сервера, поэтому нужен личный ключ API.
// Честно объясняем, где его взять, сколько это стоит и где он хранится.
export function AiKeyForm({ compact = false }) {
  const { apiKey, setApiKey, clearApiKey } = useAi();
  const toast = useToast();
  const [value, setValue] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const save = (e) => {
    e.preventDefault();
    const v = value.trim();
    if (!looksLikeKey(v)) {
      setError('Это не похоже на ключ API Anthropic: он начинается с «sk-ant-»');
      return;
    }
    setApiKey(v);
    setValue('');
    setError('');
    toast.success('Ключ сохранён', { text: 'Помощник готов к работе' });
  };

  return (
    <div className="ai-key">
      {!compact && (
        <ol className="ai-key__steps">
          <li>
            Зарегистрируйтесь в консоли разработчика Anthropic и пополните баланс API. Оплата — за использование: короткий вопрос обычно стоит меньше цента.
          </li>
          <li>
            Создайте ключ на странице{' '}
            <a className="link" href={KEY_PAGE} target="_blank" rel="noreferrer noopener">
              API Keys <ExternalLink size={12} aria-hidden />
            </a>{' '}
            и вставьте его ниже.
          </li>
        </ol>
      )}

      {apiKey ? (
        <div className="ai-key__saved">
          <KeyRound size={16} aria-hidden />
          <span>
            Ключ сохранён: <code>{maskKey(apiKey)}</code>
          </span>
          <Button
            size="sm"
            variant="danger-ghost"
            icon={Trash2}
            onClick={() => {
              clearApiKey();
              toast.info('Ключ удалён из этого браузера');
            }}
          >
            Удалить
          </Button>
        </div>
      ) : (
        <form className="form form--row" onSubmit={save}>
          <Field label="Ключ API Anthropic" htmlFor="ai-key" error={error}>
            <div className="input-wrap">
              <input
                id="ai-key"
                className="input"
                type={show ? 'text' : 'password'}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError('');
                }}
                placeholder="sk-ant-…"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!error}
              />
              <button type="button" className="input-wrap__btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Скрыть ключ' : 'Показать ключ'}>
                {show ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
              </button>
            </div>
          </Field>
          <Button type="submit" variant="primary" icon={KeyRound} disabled={!value.trim()}>
            Сохранить
          </Button>
        </form>
      )}

      <p className="ai-key__privacy">
        <ShieldCheck size={15} aria-hidden />
        <span>
          Ключ хранится только в этом браузере и отправляется только в Anthropic. Он не попадает в резервную копию. Не сохраняйте ключ на общих компьютерах.
        </span>
      </p>
    </div>
  );
}
