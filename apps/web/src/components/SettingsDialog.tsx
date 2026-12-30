import { parsePesos, type FixedCharge, type RentSettings } from '@fi/domain';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { formatInteger, formatRateInput, parseRate } from '../format';

type ChargeDraft = { id: string; label: string; amount: string };

type Draft = {
  personAName: string;
  personBName: string;
  rentPrincipal: string;
  dailyRate: string;
  graceDays: string;
  debtMonth: string;
  horizonEnd: string;
  fixedCharges: ChargeDraft[];
};

type SettingsDialogProps = {
  open: boolean;
  settings: RentSettings;
  onClose: () => void;
  onSave: (settings: RentSettings) => Promise<void>;
};

function toDraft(settings: RentSettings): Draft {
  return {
    personAName: settings.personAName,
    personBName: settings.personBName,
    rentPrincipal: formatInteger(settings.rentPrincipal),
    dailyRate: formatRateInput(settings.dailyRateBps),
    graceDays: String(settings.graceDays),
    debtMonth: settings.debtStart.slice(0, 7),
    horizonEnd: settings.horizonEnd,
    fixedCharges: settings.fixedCharges.map((charge) => ({
      id: charge.id,
      label: charge.label,
      amount: formatInteger(charge.amount),
    })),
  };
}

export function SettingsDialog({ open, settings, onClose, onSave }: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const wasOpen = useRef(false);
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      setDraft(toDraft(settings));
      setError(null);
    }
    wasOpen.current = open;
  }, [open, settings]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function updateCharge(id: string, patch: Partial<ChargeDraft>) {
    setDraft((current) => ({
      ...current,
      fixedCharges: current.fixedCharges.map((charge) => (charge.id === id ? { ...charge, ...patch } : charge)),
    }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const rentPrincipal = parsePesos(draft.rentPrincipal, { allowZero: true });
    const dailyRateBps = parseRate(draft.dailyRate);
    const graceDays = Number(draft.graceDays);
    const personAName = draft.personAName.trim();
    const personBName = draft.personBName.trim();

    if (!personAName || !personBName) {
      setError('Completá los dos nombres.');
      return;
    }
    if (rentPrincipal === null || dailyRateBps === null || !Number.isInteger(graceDays) || graceDays < 0 || graceDays > 31) {
      setError('Revisá el alquiler, el interés y los días sin punitorios.');
      return;
    }
    if (!draft.debtMonth || !draft.horizonEnd || `${draft.debtMonth}-01` > draft.horizonEnd) {
      setError('La fecha límite tiene que ser posterior al primer mes.');
      return;
    }

    const fixedCharges: FixedCharge[] = [];
    for (const charge of draft.fixedCharges) {
      const label = charge.label.trim();
      const amount = parsePesos(charge.amount, { allowZero: true });
      if (!label || amount === null) {
        setError('Revisá los cargos fijos. El monto va en pesos enteros, por ejemplo 52.127.');
        return;
      }
      fixedCharges.push({ id: charge.id, label, amount });
    }

    setBusy(true);
    setError(null);
    try {
      await onSave({
        rentPrincipal,
        dailyRateBps,
        graceDays,
        debtStart: `${draft.debtMonth}-01`,
        horizonEnd: draft.horizonEnd,
        timeZone: settings.timeZone,
        personAName,
        personBName,
        fixedCharges,
      });
      onClose();
    } catch {
      setError('No se pudieron guardar los ajustes.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet sheet-wide"
      aria-labelledby="settings-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <form className="sheet-body" onSubmit={submit}>
        <header className="sheet-head">
          <h2 id="settings-title">Ajustes del alquiler</h2>
          <button type="button" className="btn" onClick={onClose}>
            Cerrar
          </button>
        </header>
        <div className="form-grid">
          <label>
            Primera persona
            <input
              value={draft.personAName}
              maxLength={40}
              onChange={(event) => setDraft({ ...draft, personAName: event.target.value })}
            />
          </label>
          <label>
            Segunda persona
            <input
              value={draft.personBName}
              maxLength={40}
              onChange={(event) => setDraft({ ...draft, personBName: event.target.value })}
            />
          </label>
          <label>
            Alquiler con interés
            <input
              inputMode="numeric"
              value={draft.rentPrincipal}
              onChange={(event) => setDraft({ ...draft, rentPrincipal: event.target.value })}
            />
          </label>
          <label>
            Interés diario (%)
            <input
              inputMode="decimal"
              value={draft.dailyRate}
              onChange={(event) => setDraft({ ...draft, dailyRate: event.target.value })}
            />
          </label>
          <label>
            Días sin punitorios
            <input
              inputMode="numeric"
              value={draft.graceDays}
              onChange={(event) => setDraft({ ...draft, graceDays: event.target.value })}
            />
          </label>
          <label>
            Primer mes adeudado
            <input
              type="month"
              value={draft.debtMonth}
              onChange={(event) => setDraft({ ...draft, debtMonth: event.target.value })}
            />
          </label>
          <label className="span-2">
            Fecha límite del calendario
            <input
              type="date"
              value={draft.horizonEnd}
              onChange={(event) => setDraft({ ...draft, horizonEnd: event.target.value })}
            />
          </label>
        </div>
        <p className="help">El interés corre solo sobre el alquiler. Los cargos fijos se suman cada mes y no generan punitorios.</p>
        <div className="charge-list">
          {draft.fixedCharges.map((charge) => (
            <div key={charge.id} className="charge-row">
              <input
                aria-label="Nombre del cargo fijo"
                value={charge.label}
                maxLength={80}
                onChange={(event) => updateCharge(charge.id, { label: event.target.value })}
              />
              <input
                aria-label="Monto del cargo fijo"
                inputMode="numeric"
                value={charge.amount}
                onChange={(event) => updateCharge(charge.id, { amount: event.target.value })}
              />
              <button
                type="button"
                className="btn"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    fixedCharges: current.fixedCharges.filter((item) => item.id !== charge.id),
                  }))
                }
              >
                Quitar
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="btn"
          onClick={() =>
            setDraft((current) => ({
              ...current,
              fixedCharges: [...current.fixedCharges, { id: crypto.randomUUID(), label: '', amount: '' }],
            }))
          }
        >
          Agregar cargo fijo
        </button>
        {error ? <p className="form-error">{error}</p> : null}
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Guardando…' : 'Guardar'}
        </button>
      </form>
    </dialog>
  );
}
