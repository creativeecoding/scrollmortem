import { beforeEach, describe, expect, it } from 'vitest';
import { calculateAutopsy } from '@/lib/autopsy';
import { clearStoredHistory, readHistory, saveAudit, summarizeHistory, type SavedAudit } from '@/lib/history';

function audit(minutes: number, amnesiaText: string, avoidance: string, timestamp: string) {
  return {
    ...calculateAutopsy(minutes, amnesiaText),
    platform: 'TikTok',
    timestamp,
    avoidance,
    pauses: [],
    usedMic: false,
  };
}

beforeEach(() => localStorage.clear());

describe('local audit history', () => {
  it('saves completed audits newest first and clears them from local storage', () => {
    saveAudit(audit(30, '', 'Email', '29/11/26, 16:00'));
    const second = saveAudit(audit(5, 'funny dog, pasta recipe', 'Sleep', '29/11/26, 16:10'));

    expect(readHistory()).toHaveLength(2);
    expect(readHistory()[0]?.id).toBe(second.entry.id);
    clearStoredHistory();
    expect(readHistory()).toEqual([]);
  });

  it('calculates lifetime totals and aggregates avoided tasks case-insensitively', () => {
    const history = [
      { ...audit(30, '', 'Reply to email', 'one'), id: '1' },
      { ...audit(5, 'funny dog, pasta recipe', 'reply to EMAIL', 'two'), id: '2' },
      { ...audit(10, 'funny dog', 'Sleep', 'three'), id: '3' },
    ] satisfies SavedAudit[];

    expect(summarizeHistory(history)).toEqual({
      totalAudits: 3,
      averageAmnesiaRate: 92,
      totalDistance: 540,
      topAvoidedTask: 'Reply to email',
    });
  });

  it('uses dry empty states for a new device', () => {
    expect(summarizeHistory([])).toEqual({ totalAudits: 0, averageAmnesiaRate: 0, totalDistance: 0, topAvoidedTask: '—' });
  });
});

import { verdictFor as verdictTier } from '@/lib/autopsy';
describe('verdict tiers', () => {
  it('maps amnesia brackets', () => {
    expect(verdictTier(95)).toMatch(/road trip/);
    expect(verdictTier(70)).toMatch(/crumbs/);
    expect(verdictTier(40)).toMatch(/Half the session/);
    expect(verdictTier(39, 'ro')).toMatch(/surprinzător/);
  });
});
