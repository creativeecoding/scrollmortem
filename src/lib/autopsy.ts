export const MIN_MINUTES = 5;
export const MAX_MINUTES = 720;
export const SLIDER_MAX_MINUTES = 480;
export const DEFAULT_MINUTES = 30;

export function clampMinutes(value: number) {
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(value || MIN_MINUTES)));
}

import { dictionaries, type Lang } from '@/lib/i18n';

// A phone held upright is about 15 cm tall; thumb distance is counted in screens.
export const SCREEN_METERS = 0.15;

export function screensFor(meters: number) {
  return Math.round(meters / SCREEN_METERS).toLocaleString('en-US');
}

export function landmark(meters: number, lang: Lang = 'en') {
  return `≈ ${screensFor(meters)} ${dictionaries[lang].screens}`;
}

// Duration selects the same author on reprint and when switching languages.
export function quoteFor(minutes: number, lang: Lang = 'en') {
  const quotes = dictionaries[lang].quotes;
  return quotes[Math.abs(Math.floor(minutes)) % quotes.length];
}

export function verdictFor(rate: number, lang: Lang = 'en') {
  const v = dictionaries[lang].verdicts;
  return rate === 100 ? v[0] : rate >= 90 ? v[1] : rate >= 60 ? v[2] : rate >= 30 ? v[3] : v[4];
}

export function costPerIdeaFor(minutes: number, ideas: number, lang: Lang = 'en') {
  const t = dictionaries[lang];
  return ideas > 0 ? `${(minutes / ideas).toFixed(1)} ${t.perIdea}` : t.blackoutCost;
}

export function formatDistance(meters: number) {
  const base = `${meters.toLocaleString('en-US')} m`;
  if (meters < 1000) return base;
  const km = (meters / 1000).toFixed(2).replace(/\.?0+$/, '');
  return `${base} (${km} km)`;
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
    costPerIdea: costPerIdeaFor(minutes, ideasRetained),
    verdict: verdictFor(amnesiaRate),
  };
}

export type Autopsy = ReturnType<typeof calculateAutopsy> & { platform: string; timestamp: string; avoidance: string; pauses: number[]; usedMic: boolean };