import { Check } from 'lucide-react';
import { pluralize } from '../../utils/date.js';
import { shortGroup } from '../../utils/schedule.js';
import { Select } from '../ui/Field.jsx';

// Выбор группы: кнопки на широком экране, список на узком.
// Под каждой группой — число пар в выбранной неделе, как в источнике.
export function GroupPicker({ groups, value, myGroup, counts, onChange }) {
  return (
    <>
      <div className="groups" role="radiogroup" aria-label="Учебная группа">
        {groups.map((g) => {
          const on = g === value;
          return (
            <button key={g} type="button" role="radio" aria-checked={on} className={`groups__item ${on ? 'is-on' : ''}`} onClick={() => onChange(g)} title={g}>
              <span className="groups__name">
                {shortGroup(g)}
                {g === myGroup && <Check size={13} aria-label="моя группа" />}
              </span>
              <span className="groups__count">{pluralize(counts[g], ['пара', 'пары', 'пар'])}</span>
            </button>
          );
        })}
      </div>
      <Select className="groups-select" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Учебная группа">
        {groups.map((g) => (
          <option key={g} value={g}>
            {g}
            {g === myGroup ? ' (моя группа)' : ''} · {pluralize(counts[g], ['пара', 'пары', 'пар'])}
          </option>
        ))}
      </Select>
    </>
  );
}
