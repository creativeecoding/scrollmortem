import { describe, expect, it } from 'vitest';
import { calculateAutopsy, clampMinutes, DEFAULT_MINUTES, formatDistance, formatHours, landmark, quoteFor } from '@/lib/autopsy';

describe('session rules', () => {
  it('uses 100-meter fields below 400 meters', () => {
    for (const lang of ['en', 'ro'] as const) {
      expect(Number.parseFloat(landmark(360, lang).slice(2))).toBe(3.6);
      expect(Number.parseFloat(landmark(399, lang).slice(2))).toBe(4.0);
    }
  });
  it('uses 400-meter laps from 400 through 1999 meters', () => {
    for (const lang of ['en', 'ro'] as const) {
      expect(Number.parseFloat(landmark(400, lang).slice(2))).toBe(1.0);
      expect(Number.parseFloat(landmark(1440, lang).slice(2))).toBe(3.6);
      expect(Number.parseFloat(landmark(1999, lang).slice(2))).toBe(5.0);
    }
  });
  it('uses kilometers from 2000 meters', () => {
    for (const lang of ['en', 'ro'] as const) {
      expect(Number.parseFloat(landmark(2000, lang).slice(2))).toBe(2.0);
      expect(Number.parseFloat(landmark(5040, lang).slice(2))).toBe(5.0);
    }
    expect(formatDistance(2160)).toBe('2,160 m');
  });
  it('selects a deterministic quote shared across languages', () => {
    const authors = new Set<string>();
    for (const minutes of [30, 31, 32, 33]) {
      const first = quoteFor(minutes, 'en');
      expect(first).toBeDefined();
      expect(quoteFor(minutes, 'en')).toEqual(first);
      expect(quoteFor(minutes, 'ro')?.author).toBe(first?.author);
      if (first) authors.add(first.author);
    }
    expect(authors.size).toBe(4);
  });
  it('formats hour readouts from 60 minutes', () => {
    expect(formatHours(90)).toBe('1.5h');
    expect(formatHours(420)).toBe('7h');
    expect(formatHours(45)).toBe('');
  });
  it('defaults to 30 minutes and limits sessions to 5–720', () => {
    expect(DEFAULT_MINUTES).toBe(30);
    expect(clampMinutes(0)).toBe(5);
    expect(clampMinutes(800)).toBe(720);
  });
  it('estimates two clips and twelve meters per minute', () => {
    expect(calculateAutopsy(30, '').videosWatched).toBe(60);
    expect(calculateAutopsy(30, '').distance).toBe(360);
  });
  it('counts only segments with at least two words across all separators', () => {
    expect(calculateAutopsy(30, 'cat, funny dog; pasta recipe. cool dance\nnew song; wow').ideasRetained).toBe(4);
  });
  it('rounds amnesia and calculates minutes per retained idea', () => {
    const audit = calculateAutopsy(30, 'funny dog, pasta recipe');
    expect(audit.amnesiaRate).toBe(97);
    expect(audit.costPerIdea).toBe('15.0 min / idea');
  });
  it('handles total blackout and fades ink to 0.58', () => {
    const audit = calculateAutopsy(30, '');
    expect(audit.ideasRetained).toBe(0);
    expect(audit.amnesiaRate).toBe(100);
    expect(audit.costPerIdea).toBe('∞ min (total blackout)');
    expect(audit.inkOpacity).toBeCloseTo(0.58);
  });
  it('clamps amnesia to zero and full ink for more ideas than clips', () => {
    const audit = calculateAutopsy(5, Array(12).fill('retained idea').join(','));
    expect(audit.amnesiaRate).toBe(0);
    expect(audit.inkOpacity).toBe(1);
    expect(audit.forgotten).toBe(0);
  });
});
