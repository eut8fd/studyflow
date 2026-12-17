import { useState } from 'react';
import { ArrowDown, ArrowUp, Lightbulb, Plus, Trash2 } from 'lucide-react';
import { LIMITS, allLessons, moveItem, validateAssignment } from '../../utils/content.js';
import { Button, IconButton } from '../ui/Button.jsx';
import { Field, Select } from '../ui/Field.jsx';
import { Modal } from '../ui/Modal.jsx';

// Задание курса: условие, урок, срок и подсказки, которые студент
// открывает по одной — сначала намёк, потом ближе к решению
export function AssignmentFormModal({ course, assignment, onClose, onSave }) {
  const [draft, setDraft] = useState(() => structuredClone(assignment));
  const [errors, setErrors] = useState({});
  const isNew = !course.assignments.some((a) => a.id === assignment.id);
  const lessons = allLessons(course);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setHint = (i, value) => set({ hints: draft.hints.map((h, j) => (j === i ? value : h)) });

  const submit = (e) => {
    e.preventDefault();
    const clean = { ...draft, title: draft.title.trim(), description: draft.description.trim(), hints: draft.hints.map((h) => h.trim()).filter(Boolean) };
    const errs = validateAssignment(clean);
    setErrors(errs);
    if (!Object.keys(errs).length) onSave(clean);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'Новое задание' : 'Задание'}
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>Отмена</Button>
          <Button variant="primary" type="submit" form="assignment-form">
            {isNew ? 'Добавить задание' : 'Сохранить'}
          </Button>
        </>
      }
    >
      <form id="assignment-form" className="form" onSubmit={submit} noValidate>
        <Field label="Название" htmlFor="as-title" error={errors.title} required>
          <input id="as-title" className="input" value={draft.title} maxLength={LIMITS.title} placeholder="Например: Найти производные функций" onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Условие" htmlFor="as-desc" hint="Можно оформлять: **жирный**, списки «- пункт», `код`, ссылки">
          <textarea id="as-desc" className="input textarea" rows={6} value={draft.description} maxLength={LIMITS.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <div className="form__row">
          <Field label="К уроку" htmlFor="as-lesson" hint="Студент увидит ссылку на урок">
            <Select id="as-lesson" value={draft.lessonId} onChange={(e) => set({ lessonId: e.target.value })}>
              <option value="">Без урока</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Сдать до" htmlFor="as-due" error={errors.due} hint="Можно не указывать">
            <input id="as-due" type="date" className="input" value={draft.due} onChange={(e) => set({ due: e.target.value })} />
          </Field>
        </div>

        <fieldset className="editor-list">
          <legend className="field__label">Подсказки</legend>
          <p className="field__hint">Студент открывает их по очереди. Первая — лёгкий намёк, последняя — почти решение.</p>
          {draft.hints.map((h, i) => (
            <div className="editor-list__item" key={i}>
              <span className="editor-list__num" aria-hidden>
                <Lightbulb size={14} />
                {i + 1}
              </span>
              <textarea className="input textarea" rows={2} value={h} maxLength={LIMITS.hint} aria-label={`Подсказка ${i + 1}`} onChange={(e) => setHint(i, e.target.value)} />
              <div className="editor-list__tools">
                <IconButton icon={ArrowUp} label="Выше" size={16} disabled={i === 0} onClick={() => set({ hints: moveItem(draft.hints, i, -1) })} />
                <IconButton icon={ArrowDown} label="Ниже" size={16} disabled={i === draft.hints.length - 1} onClick={() => set({ hints: moveItem(draft.hints, i, 1) })} />
                <IconButton icon={Trash2} label="Удалить подсказку" size={16} onClick={() => set({ hints: draft.hints.filter((_, j) => j !== i) })} />
              </div>
            </div>
          ))}
          {draft.hints.length < LIMITS.hints && (
            <Button size="sm" icon={Plus} onClick={() => set({ hints: [...draft.hints, ''] })}>
              Добавить подсказку
            </Button>
          )}
        </fieldset>
      </form>
    </Modal>
  );
}
