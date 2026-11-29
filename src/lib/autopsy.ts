export const MIN_MINUTES = 5;
export const MAX_MINUTES = 720;
export const SLIDER_MAX_MINUTES = 480;
export const DEFAULT_MINUTES = 30;

export function clampMinutes(value: number) {
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(value || MIN_MINUTES)));
}

export function landmark(meters: number) {
  if (meters < 400) return `≈ ${(meters / 80).toFixed(1)} city blocks`;
  if (meters < 2000) return `≈ ${(meters / 400).toFixed(1)} track laps`;
  return `≈ ${(meters / 1000).toFixed(1)} km walked by your thumb`;
}

export function formatDistance(meters: number) {
  if (meters >= 10000) return `${(meters / 1000).toFixed(2)} km`;
  return `${meters.toLocaleString('en-US')} m`;
}

export function formatHours(minutes: number) {
  return minutes >= 60 ? `${Number((minutes / 60).toFixed(1))}h` : '';
}

export function calculateAutopsy(minutes: number, text: string) {
  const ideas = text.split(/[\n,;.]+/).map((idea) => idea.trim()).filter((idea) => idea.split(/\s+/).filter(Boolean).length >= 2);
  const videosWatched = minutes * 2;
  const ideasRetained = ideas.length;
  const amnesiaRate = Math.max(0, Math.min(100, Math.round((1 - ideasRetained / videosWatched) * 100)));
  return {
    minutes, ideas, videosWatched, ideasRetained, amnesiaRate,
    distance: minutes * 12,
    forgotten: Math.max(0, videosWatched - ideasRetained),
    inkOpacity: 1 - (amnesiaRate / 100) * 0.42,
    costPerIdea: ideasRetained > 0 ? `${(minutes / ideasRetained).toFixed(1)} min / idea` : '∞ min (total blackout)',
    verdict: amnesiaRate === 100 ? 'Your thumb went on a journey. Your brain stayed home.' : amnesiaRate >= 90 ? 'A lot of scrolling. Remarkably little to show for it.' : amnesiaRate >= 60 ? 'You kept the crumbs. The algorithm kept your afternoon.' : amnesiaRate >= 30 ? 'Some thoughts made it out alive. A rare occurrence.' : 'You actually remembered things. The algorithm is concerned.',
  };
}

export type Autopsy = ReturnType<typeof calculateAutopsy> & { platform: string; timestamp: string; avoidance: string; pauses: number[]; usedMic: boolean };