import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, LocateFixed } from 'lucide-react';
import { formatShort } from '../../utils/date.js';
import { Button, IconButton } from '../ui/Button.jsx';
import { Select } from '../ui/Field.jsx';

export function WeekNavigator({ schedule, week, currentWeek, onChange }) {
  const stripRef = useRef(null);

  // Выбранная неделя всегда видна в ленте, даже на узком экране
  useEffect(() => {
    const el = stripRef.current?.querySelector('[aria-pressed="true"]');
    if (el && stripRef.current) {
      const strip = stripRef.current;
      const left = el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2;
      strip.scrollTo({ left, behavior: 'smooth' });
    }
  }, [week]);

  const weeks = Array.from({ length: schedule.totalWeeks }, (_, i) => i + 1);
  return (
    <div className="weeknav">
      <div className="weeknav__row">
        <IconButton icon={ChevronLeft} label="Предыдущая неделя" variant="outline" onClick={() => onChange(week - 1)} disabled={week <= 1} />
        <Select className="weeknav__select" value={week} onChange={(e) => onChange(Number(e.target.value))} aria-label="Учебная неделя">
          {weeks.map((w) => {
            const r = schedule.weekRange(w);
            return (
              <option key={w} value={w}>
                Неделя {w} · {formatShort(r.from)} – {formatShort(r.to)}
                {schedule.isPreliminary(w) ? ' · предв.' : ''}
                {w === currentWeek ? ' · текущая' : ''}
              </option>
            );
          })}
        </Select>
        <IconButton icon={ChevronRight} label="Следующая неделя" variant="outline" onClick={() => onChange(week + 1)} disabled={week >= schedule.totalWeeks} />
        <Button variant={week === currentWeek ? 'secondary' : 'primary'} size="md" icon={LocateFixed} onClick={() => onChange(currentWeek)} disabled={week === currentWeek} className="weeknav__today">
          Текущая неделя
        </Button>
      </div>
      <div className="weekstrip" ref={stripRef} role="group" aria-label="Недели семестра">
        {weeks.map((w) => (
          <button
            key={w}
            type="button"
            className={`weekstrip__item ${w === week ? 'is-on' : ''} ${w === currentWeek ? 'is-current' : ''} ${schedule.isPreliminary(w) ? 'is-prelim' : ''}`}
            aria-pressed={w === week}
            aria-label={`Неделя ${w}${w === currentWeek ? ', текущая' : ''}${schedule.isPreliminary(w) ? ', предварительное расписание' : ''}`}
            onClick={() => onChange(w)}
          >
            {w}
          </button>
        ))}
      </div>
    </div>
  );
}
