import type { MonthProjection } from '@fi/domain';
import { formatMoney, formatMonth, formatPercentFromBps } from '../format';

type MonthListProps = {
  months: MonthProjection[];
  dailyRateBps: number;
  pendingMonth: string | null;
  onToggle: (month: string, settled: boolean) => void;
};

export function MonthList({ months, dailyRateBps, pendingMonth, onToggle }: MonthListProps) {
  if (months.length === 0) {
    return <p className="help">No hay meses adeudados en la fecha elegida.</p>;
  }

  return (
    <div className="month-list">
      {months.map((month) => {
        const opening = month.rentPrincipal + month.fixedTotal;
        return (
          <article
            key={month.month}
            className={['month-card', month.settled ? 'settled' : '', !month.withinGrace && !month.settled ? 'has-interest' : '']
              .filter(Boolean)
              .join(' ')}
          >
            <header className="month-head">
              <div>
                <h3>{formatMonth(month.from)}</h3>
                {month.settled ? <p className="badge">Pago · fuera del total</p> : null}
              </div>
              <strong>{formatMoney(month.subtotal)}</strong>
            </header>
            <dl>
              <div>
                <dt>Alquiler</dt>
                <dd>{formatMoney(month.rentPrincipal)}</dd>
              </div>
              {month.fixedCharges.map((charge) => (
                <div key={charge.id}>
                  <dt>{charge.label}</dt>
                  <dd>{formatMoney(charge.amount)}</dd>
                </div>
              ))}
              <div>
                <dt>Monto del 1 al {Math.max(month.days, 1) > 10 ? '10' : String(month.days)}</dt>
                <dd>{formatMoney(opening)}</dd>
              </div>
              <div className="interest-line">
                <dt>
                  {month.withinGrace
                    ? 'Sin punitorios'
                    : `Punitorios · ${formatPercentFromBps(dailyRateBps)} × ${month.days} días`}
                </dt>
                <dd>{formatMoney(month.interest)}</dd>
              </div>
            </dl>
            <p className="help">
              {month.withinGrace
                ? 'La fecha cae entre el día 1 y el 10 de este mes.'
                : `El ${formatPercentFromBps(dailyRateBps)} se calcula sobre ${formatMoney(month.rentPrincipal)} desde el día 1.`}
            </p>
            <button
              type="button"
              className="btn no-print"
              disabled={pendingMonth === month.month}
              onClick={() => onToggle(month.month, !month.settled)}
            >
              {pendingMonth === month.month ? 'Guardando…' : month.settled ? 'Volver a sumar' : 'Marcar como pago'}
            </button>
          </article>
        );
      })}
    </div>
  );
}
