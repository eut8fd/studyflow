import { useState } from 'react';
import { ArrowRight, GraduationCap, Presentation } from 'lucide-react';
import { useScheduleState } from '../../context/ScheduleContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { shortGroup } from '../../utils/schedule.js';
import { Button } from '../ui/Button.jsx';
import { Field, Select } from '../ui/Field.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Segmented } from '../ui/Segmented.jsx';
import { Logo } from './Logo.jsx';

// Первое знакомство: кто вы, имя и группа. Можно пропустить — тогда останется
// группа по умолчанию, а имя легко задать позже в настройках.
export function WelcomeModal() {
  const { settings, update } = useSettings();
  const { schedule } = useScheduleState();
  const toast = useToast();
  const [name, setName] = useState(settings.name);
  const [group, setGroup] = useState(schedule ? schedule.resolveGroup(settings.group) : settings.group);
  const [role, setRole] = useState(settings.role);
  const teacher = role === 'teacher';

  const finish = (e) => {
    e?.preventDefault();
    update({ name: name.trim(), group, role, onboarded: true });
    toast.success(name.trim() ? `Добро пожаловать, ${name.trim()}!` : 'Добро пожаловать!', {
      text: teacher ? 'Кабинет преподавателя — в меню слева' : `Группа ${shortGroup(group)} · данные хранятся в этом браузере`,
    });
  };

  return (
    <Modal
      open
      onClose={() => update({ onboarded: true })}
      title="Добро пожаловать в StudyFlow"
      description="Расписание Digital College, курсы, задания и прогресс — в одном месте"
      size="sm"
      className="welcome"
      footer={
        <>
          <Button variant="ghost" onClick={() => update({ onboarded: true })}>Пропустить</Button>
          <Button variant="primary" type="submit" form="welcome-form" iconRight={ArrowRight}>Начать</Button>
        </>
      }
    >
      <div className="welcome__logo">
        <Logo size={44} />
      </div>
      <form id="welcome-form" className="form" onSubmit={finish}>
        <Field label="Вы">
          <Segmented
            label="Вы студент или преподаватель"
            value={role}
            onChange={setRole}
            options={[
              { value: 'student', label: 'Студент', icon: GraduationCap },
              { value: 'teacher', label: 'Преподаватель', icon: Presentation },
            ]}
          />
        </Field>
        <Field label="Как вас зовут?" htmlFor="welcome-name">
          <input id="welcome-name" className="input" value={name} maxLength={40} placeholder="Имя" onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
        </Field>
        <Field label={teacher ? 'Группа для расписания' : 'Ваша группа'} htmlFor="welcome-group" hint={teacher ? 'Можно поменять в настройках в любой момент' : undefined}>
          <Select id="welcome-group" value={group} onChange={(e) => setGroup(e.target.value)}>
            {(schedule?.groups || [settings.group]).map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </Select>
        </Field>
      </form>
    </Modal>
  );
}
