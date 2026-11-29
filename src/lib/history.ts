import type { Autopsy } from '@/lib/autopsy';

export const HISTORY_STORAGE_KEY = 'scrollmortem.history.v1';

export type SavedAudit = Autopsy & { id: string };

export type HistorySummary = {
  totalAudits: number;
  averageAmnesiaRate: number;
  totalDistance: number;
  topAvoidedTask: string;
};

function isSavedAudit(value: unknown): value is SavedAudit {
  if (!value || typeof value !== 'object') return false;
  const audit = value as Partial<SavedAudit>;
  return typeof audit.id === 'string'
    && typeof audit.timestamp === 'string'
    && typeof audit.platform === 'string'
    && typeof audit.minutes === 'number'
    && typeof audit.amnesiaRate === 'number'
    && typeof audit.distance === 'number'
    && typeof audit.avoidance === 'string'
    && Array.isArray(audit.ideas)
    && Array.isArray(audit.pauses);
}

export function readHistory(): SavedAudit[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter(isSavedAudit) : [];
  } catch {
    return [];
  }
}

export function saveAudit(audit: Autopsy): { entry: SavedAudit; history: SavedAudit[] } {
  const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const entry = { ...audit, id };
  const history = [entry, ...readHistory()];
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // A completed audit still works when storage is full or unavailable.
  }
  return { entry, history };
}

export function clearStoredHistory() {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // The in-memory history is cleared by the caller even if storage is blocked.
  }
}

export function summarizeHistory(history: SavedAudit[]): HistorySummary {
  const avoided = new Map<string, { label: string; count: number }>();
  for (const audit of history) {
    const label = audit.avoidance.trim();
    if (!label) continue;
    const key = label.toLocaleLowerCase();
    const current = avoided.get(key);
    avoided.set(key, { label: current?.label ?? label, count: (current?.count ?? 0) + 1 });
  }

  return {
    totalAudits: history.length,
    averageAmnesiaRate: history.length === 0
      ? 0
      : Math.round(history.reduce((total, audit) => total + audit.amnesiaRate, 0) / history.length),
    totalDistance: history.reduce((total, audit) => total + audit.distance, 0),
    topAvoidedTask: [...avoided.values()].sort((a, b) => b.count - a.count)[0]?.label ?? '—',
  };
}
