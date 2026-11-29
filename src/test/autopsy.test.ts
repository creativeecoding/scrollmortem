import { describe, expect, it } from 'vitest';
import { calculateAutopsy, clampMinutes, DEFAULT_MINUTES } from '@/lib/autopsy';

describe('session rules', () => {
  it('defaults to 30 minutes and limits sessions to 5–180', () => {
    expect(DEFAULT_MINUTES).toBe(30);
    expect(clampMinutes(0)).toBe(5);
    expect(clampMinutes(200)).toBe(180);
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