import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useConfession } from '@/hooks/use-confession';

class MockRecognition {
  static current: MockRecognition | null = null;
  continuous = false;
  interimResults = false;
  lang = '';
  onresult: ((event: { resultIndex: number; results: { length: number; [index: number]: { isFinal: boolean; 0: { transcript: string } } } }) => void) | null = null;
  onerror = null;
  onend: (() => void) | null = null;
  constructor() { MockRecognition.current = this; }
  start() {}
  stop() { this.onend?.(); }
  abort() {}
}

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(window, 'SpeechRecognition');
  MockRecognition.current = null;
});

describe('voice confession', () => {
  it('stops at exactly 15 seconds and prints pauses longer than 1.5 seconds', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
    Object.defineProperty(window, 'SpeechRecognition', { value: MockRecognition, configurable: true });
    const transcript = vi.fn();
    const { result } = renderHook(() => useConfession(transcript));
    act(() => result.current.start());
    expect(result.current.recording).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1000);
      MockRecognition.current?.onresult?.({ resultIndex: 0, results: { length: 1, 0: { isFinal: true, 0: { transcript: 'a funny dog' } } } });
    });
    expect(result.current.pauses).toEqual([]);
    expect(transcript).toHaveBeenCalledWith('a funny dog, ');
    act(() => {
      vi.advanceTimersByTime(4200);
      MockRecognition.current?.onresult?.({ resultIndex: 0, results: { length: 1, 0: { isFinal: true, 0: { transcript: 'a pasta recipe' } } } });
    });
    expect(result.current.pauses).toEqual([4.2]);
    act(() => vi.advanceTimersByTime(9799));
    expect(result.current.recording).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.recording).toBe(false);
    expect(result.current.remaining).toBe(0);
    expect(result.current.pauses).toEqual([4.2, 9.8]);
    expect(result.current.usedMic).toBe(true);
  });
});