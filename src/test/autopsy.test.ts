import { describe, expect, it } from 'vitest';
import { calculateAutopsy, clampMinutes, DEFAULT_MINUTES, formatDistance, formatHours, landmark } from '@/lib/autopsy';

describe('session rules', () => {
  it('uses grounded distance comparisons', () => {
    expect(landmark(360)).toBe('≈ 4.5 city blocks');
    expect(landmark(1440)).toBe('≈ 3.6 track laps');
    expect(landmark(5040)).toBe('≈ 5.0 km walked by your thumb');
    expect(formatDistance(2160)).toBe('2,160 m');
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
describe('romanian receipt copy', () => {
  it('uses Romanian distance, cost and verdict wording', async () => {
    const { costPerIdeaFor, verdictFor } = await import('@/lib/autopsy');
    expect(landmark(360, 'ro')).toBe('≈ 4.5 blocuri');
    expect(landmark(1440, 'ro')).toBe('≈ 3.6 ture de pistă');
    expect(landmark(5040, 'ro')).toBe('≈ 5.0 km parcurși de deget');
    expect(costPerIdeaFor(30, 2, 'ro')).toBe('15.0 min / idee');
    expect(verdictFor(95, 'ro')).toBe('Mult scroll. Remarcabil de puțin de arătat după el.');
  });
});
