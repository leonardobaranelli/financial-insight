import { compareISO, daysInMonth, formatISODate, listMonthStarts, mondayIndex, parseISODate } from '@fi/domain';
import { formatLongDate, formatMonth } from '../format';

const WEEKDAYS = [
  { short: 'L', name: 'lunes' },
  { short: 'M', name: 'martes' },
  { short: 'X', name: 'miércoles' },
  { short: 'J', name: 'jueves' },
  { short: 'V', name: 'viernes' },
  { short: 'S', name: 'sábado' },
  { short: 'D', name: 'domingo' },
];

type CalendarProps = {
  min: string;
  max: string;
  value: string;
  today: string;
  onChange: (iso: string) => void;
};

export function Calendar({ min, max, value, today, onChange }: CalendarProps) {
  const months = listMonthStarts(min, max);

  return (
    <div className="calendar">
      {months.map((start) => {
        const count = daysInMonth(start);
        const { y, m } = parseISODate(start);
        const cells: Array<string | null> = Array.from({ length: mondayIndex(start) }, () => null);
        for (let day = 1; day <= count; day += 1) {
          cells.push(formatISODate({ y, m, d: day }));
        }

        return (
          <section key={start} className="month-grid" aria-label={formatMonth(start)}>
            <h3>{formatMonth(start)}</h3>
            <div className="weekdays" aria-hidden="true">
              {WEEKDAYS.map((day) => (
                <span key={day.name}>{day.short}</span>
              ))}
            </div>
            <div className="days">
              {cells.map((iso, index) => {
                if (!iso) return <span key={`${start}-empty-${index}`} className="day-empty" />;
                const disabled = compareISO(iso, min) < 0 || compareISO(iso, max) > 0;
                const selected = iso === value;
                const isToday = iso === today;
                return (
                  <button
                    key={iso}
                    type="button"
                    className={['day', selected ? 'selected' : '', isToday ? 'today' : ''].filter(Boolean).join(' ')}
                    disabled={disabled}
                    aria-pressed={selected}
                    aria-label={formatLongDate(iso)}
                    onClick={() => onChange(iso)}
                  >
                    {Number(iso.slice(-2))}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
