import { useMemo, useState } from 'react';
import { Presentation } from 'lucide-react';
import { useSchedule } from '../../context/ScheduleContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { OTHER_SUBJECT } from '../../utils/tasks.js';
import { Button } from '../ui/Button.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { Field, Select } from '../ui/Field.jsx';
import { ContentGate } from './ContentGate.jsx';

// Разделы кабинета преподавателя: без этой роли — объяснение и кнопка,
// с ней — ждём файл курсов, как и остальные учебные разделы
export function TeacherGate({ children }) {
  const { settings, update } = useSettings();
  if (settings.role !== 'teacher') {
    return (
      <EmptyState
        icon={Presentation}
        title="Кабинет преподавателя"
        text="Здесь преподаватели готовят курсы, уроки, тесты и задания с подсказками и публикуют их для студентов."
        action={
          <Button variant="primary" icon={Presentation} onClick={() => update({ role: 'teacher' })}>
            Я преподаватель
          </Button>
        }
      />
    );
  }
  return <ContentGate>{children}</ContentGate>;
}

// Все предметы колледжа из расписания, без привязки к группе
function useAllSubjects() {
  const schedule = useSchedule();
  return useMemo(() => [...new Set(schedule.groups.flatMap((g) => schedule.subjects(g)))].sort((a, b) => a.localeCompare(b, 'ru')), [schedule]);
}

// Предмет курса: из расписания колледжа или свой
export function SubjectField({ value, onChange, error, id }) {
  const subjects = useAllSubjects();
  const [custom, setCustom] = useState(() => !!value && !subjects.includes(value));
  return (
    <Field label="Предмет" htmlFor={id} error={error} required>
      <Select
        id={id}
        value={custom ? OTHER_SUBJECT : value}
        onChange={(e) => {
          const v = e.target.value;
          setCustom(v === OTHER_SUBJECT);
          onChange(v === OTHER_SUBJECT ? '' : v);
        }}
      >
        <option value="">Выберите предмет</option>
        {subjects.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
        <option value={OTHER_SUBJECT}>Другой предмет…</option>
      </Select>
      {custom && <input className="input subject-custom" value={value} maxLength={80} placeholder="Название предмета" aria-label="Название предмета" onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}
