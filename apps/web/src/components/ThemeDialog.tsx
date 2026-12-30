import { useEffect, useRef } from 'react';
import { presets, type PresetName, type ThemeColors } from '../theme';

const FIELDS: Array<{ key: keyof ThemeColors; label: string }> = [
  { key: 'bg', label: 'Fondo' },
  { key: 'surface', label: 'Tarjetas' },
  { key: 'text', label: 'Texto' },
  { key: 'muted', label: 'Texto secundario' },
  { key: 'primary', label: 'Principal' },
  { key: 'accent', label: 'Acento' },
  { key: 'danger', label: 'Punitorios' },
  { key: 'border', label: 'Bordes' },
];

const PRESET_LABELS: Record<PresetName, string> = {
  papel: 'Papel',
  tinta: 'Tinta',
  rio: 'Río',
  terra: 'Terra',
};

type ThemeDialogProps = {
  open: boolean;
  colors: ThemeColors;
  onClose: () => void;
  onColor: (key: keyof ThemeColors, value: string) => void;
  onPreset: (name: PresetName) => void;
  onReset: () => void;
};

export function ThemeDialog({ open, colors, onClose, onColor, onPreset, onReset }: ThemeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="theme-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="sheet-body">
        <header className="sheet-head">
          <h2 id="theme-title">Apariencia</h2>
          <button type="button" className="btn" onClick={onClose}>
            Listo
          </button>
        </header>
        <p className="help">Los colores quedan guardados en este navegador.</p>
        <div className="preset-row">
          {(Object.keys(presets) as PresetName[]).map((name) => (
            <button key={name} type="button" className="preset" onClick={() => onPreset(name)}>
              <span className="swatch" style={{ background: presets[name].primary }} />
              {PRESET_LABELS[name]}
            </button>
          ))}
        </div>
        <div className="color-grid">
          {FIELDS.map((field) => (
            <label key={field.key} className="color-field">
              <span>{field.label}</span>
              <input
                type="color"
                value={colors[field.key]}
                aria-label={field.label}
                onChange={(event) => onColor(field.key, event.target.value)}
              />
            </label>
          ))}
        </div>
        <button type="button" className="btn" onClick={onReset}>
          Restablecer
        </button>
      </div>
    </dialog>
  );
}
