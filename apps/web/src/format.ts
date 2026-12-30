import { parseISODate } from '@fi/domain';

const wholePesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const pesosWithCents = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(value: number): string {
  const hasCents = Math.round(value * 100) % 100 !== 0;
  return (hasCents ? pesosWithCents : wholePesos).format(value);
}

export function formatInteger(value: number): string {
  return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(value);
}

export function formatPercentFromBps(bps: number): string {
  const text = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(bps / 100);
  return `${text}%`;
}

export function formatRateInput(bps: number): string {
  return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(bps / 100);
}

export function parseRate(input: string): number | null {
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (value < 0 || value > 100) return null;
  return Math.round(value * 100);
}

function utcDate(iso: string): Date {
  const { y, m, d } = parseISODate(iso);
  return new Date(Date.UTC(y, m - 1, d));
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatLongDate(iso: string): string {
  const text = new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utcDate(iso));
  return capitalize(text);
}

export function formatMonth(iso: string): string {
  const text = new Intl.DateTimeFormat('es-AR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utcDate(`${iso.slice(0, 7)}-01`));
  return capitalize(text);
}
