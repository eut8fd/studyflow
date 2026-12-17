import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';
import { CONTENT_FILE, serializeContent } from '../../utils/content.js';
import { Button } from '../ui/Button.jsx';
import { Modal } from '../ui/Modal.jsx';

// Публикация без сервера: файл с материалами заменяется в репозитории сайта
// на GitHub, после этого сайт пересобирается и обновляется у всех студентов
export function PublishModal({ content, onClose }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const json = serializeContent(content);

  const download = () => {
    try {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = CONTENT_FILE;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast.error('Не удалось сохранить файл', { text: e.message });
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      toast.success('Содержимое файла скопировано');
    } catch {
      toast.error('Браузер не дал скопировать', { text: 'Скачайте файл кнопкой «Скачать»' });
    }
  };

  return (
    <Modal open onClose={onClose} title="Опубликовать материалы" description="Студенты увидят изменения после обновления файла на сайте" size="md">
      <ol className="publish-steps">
        <li>
          <p className="publish-steps__title">Сохраните файл с материалами</p>
          <p className="muted">
            Файл <code>{CONTENT_FILE}</code>, {Math.max(1, Math.round(json.length / 1024))} КБ — все курсы, уроки, тесты и задания.
          </p>
          <div className="publish-steps__actions">
            <Button variant="primary" icon={Download} onClick={download}>
              Скачать {CONTENT_FILE}
            </Button>
            <Button icon={copied ? Check : Copy} onClick={copy}>
              {copied ? 'Скопировано' : 'Скопировать содержимое'}
            </Button>
          </div>
        </li>
        <li>
          <p className="publish-steps__title">Замените файл в репозитории сайта на GitHub</p>
          <p className="muted">
            Откройте папку <code>public/content</code> (если загружали готовый сайт без исходников — папку <code>content</code>), нажмите «Add file → Upload files», перетащите скачанный файл и нажмите «Commit changes». Или откройте <code>courses.json</code>, нажмите карандаш «Edit», вставьте скопированное содержимое и сохраните.
          </p>
        </li>
        <li>
          <p className="publish-steps__title">Подождите 1–2 минуты</p>
          <p className="muted">GitHub Pages обновит сайт, и студенты увидят новые материалы. Ваш черновик останется здесь — можно продолжать работу.</p>
        </li>
      </ol>
    </Modal>
  );
}
