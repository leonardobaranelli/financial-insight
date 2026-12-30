import type { ExtraItem, RentSettings } from '@fi/domain';

const PASSWORD_KEY = 'fi-access';

export type BootstrapResponse = {
  today: string;
  settings: RentSettings;
  extras: ExtraItem[];
  settledMonths: string[];
};

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with status ${status}`);
    this.name = 'ApiError';
  }
}

export function getAccessPassword(): string {
  return sessionStorage.getItem(PASSWORD_KEY) ?? '';
}

export function setAccessPassword(value: string): void {
  if (value) sessionStorage.setItem(PASSWORD_KEY, value);
  else sessionStorage.removeItem(PASSWORD_KEY);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('accept', 'application/json');
  const password = getAccessPassword();
  if (password) headers.set('x-access-password', password);
  if (init?.body) headers.set('content-type', 'application/json');

  let response: Response;
  try {
    response = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(0);
  }

  if (!response.ok) throw new ApiError(response.status);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function fetchBootstrap(): Promise<BootstrapResponse> {
  return request('/api/bootstrap');
}

export function updateSettings(settings: RentSettings): Promise<RentSettings> {
  return request('/api/settings', { method: 'PUT', body: JSON.stringify(settings) });
}

export function createExtra(input: { label: string; amount: number }): Promise<ExtraItem> {
  return request('/api/extras', { method: 'POST', body: JSON.stringify(input) });
}

export function deleteExtra(id: string): Promise<void> {
  return request(`/api/extras/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function settleMonth(month: string): Promise<{ settledMonths: string[] }> {
  return request(`/api/months/${month}/settle`, { method: 'POST' });
}

export function unsettleMonth(month: string): Promise<{ settledMonths: string[] }> {
  return request(`/api/months/${month}/settle`, { method: 'DELETE' });
}
