import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useConfession } from '@/hooks/use-confession';

class MockRecognition {
  static current: MockRecognition | null = null;
  continuous = false;
  interimResults = false;
  lang = '';
  start = vi.fn();
  stop = vi.fn(() => { this.onend?.(); });
  abort = vi.fn();
  onresult: ((event: { resultIndex: number; results: { length: number; [index: number]: { isFinal: boolean; 0: { transcript: string } } } }) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  constructor() { MockRecognition.current = this; }
}

class MockMediaRecorder {
  static current: MockMediaRecorder | null = null;
  state = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor(readonly stream: MediaStream) { MockMediaRecorder.current = this; }
  start() {
    this.state = 'recording';
    this.ondataavailable?.({ data: new Blob(['recorded audio'], { type: this.mimeType }) });
  }
  stop() { this.state = 'inactive'; this.onstop?.(); }
}

class MockAudioContext {
  static rms = 0.2;
  readonly state = 'running';
  createMediaStreamSource() { return { connect: vi.fn() }; }
  createAnalyser() {
    return {
      fftSize: 512,
      getByteTimeDomainData: (samples: Uint8Array) => {
        const amplitude = Math.round(MockAudioContext.rms * 128);
        samples.fill(128 + amplitude);
      },
    };
  }
  resume() { return Promise.resolve(); }
  close() { return Promise.resolve(); }
}

const track = { stop: vi.fn() };
const stream = { getTracks: () => [track] } as unknown as MediaStream;
const getUserMedia = vi.fn();
let frame: FrameRequestCallback | null = null;

function mockBrowser() {
  vi.stubGlobal('MediaRecorder', MockMediaRecorder);
  vi.stubGlobal('AudioContext', MockAudioContext);
  vi.stubGlobal('SpeechRecognition', MockRecognition);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frame = callback; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { frame = null; });
  vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:confession'), revokeObjectURL: vi.fn() });
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
  getUserMedia.mockResolvedValue(stream);
}

async function startHook(result: { current: ReturnType<typeof useConfession> }) {
  await act(async () => {
    result.current.start();
    await Promise.resolve();
    await Promise.resolve();
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  MockRecognition.current = null;
  MockMediaRecorder.current = null;
  MockAudioContext.rms = 0.2;
  frame = null;
});

describe('voice confession', () => {
  it('keeps real audio recording for exactly 15 seconds and restarts early speech recognition', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
    mockBrowser();
    const transcript = vi.fn();
    const { result } = renderHook(() => useConfession(transcript, 'ro'));
    await startHook(result);

    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(MockRecognition.current?.continuous).toBe(true);
    expect(MockRecognition.current?.interimResults).toBe(true);
    expect(MockRecognition.current?.lang).toBe('ro-RO');
    expect(MockMediaRecorder.current?.state).toBe('recording');
    expect(result.current.recording).toBe(true);

    act(() => { vi.advanceTimersByTime(1000); });
    act(() => { MockRecognition.current?.onend?.(); });
    expect(MockRecognition.current?.start).toHaveBeenCalledTimes(2);
    expect(result.current.recording).toBe(true);

    act(() => {
      MockRecognition.current?.onresult?.({ resultIndex: 0, results: { length: 1, 0: { isFinal: true, 0: { transcript: 'un câine amuzant' } } } });
    });
    expect(transcript).toHaveBeenCalledWith('un câine amuzant, ');

    act(() => { vi.advanceTimersByTime(13999); });
    expect(result.current.recording).toBe(true);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.recording).toBe(false);
    expect(result.current.remaining).toBe(0);
    expect(result.current.usedMic).toBe(true);
    expect(MockMediaRecorder.current?.state).toBe('inactive');
    expect(track.stop).toHaveBeenCalled();
    expect(result.current.error).toBe('');
  });

  it('records audio without SpeechRecognition and exposes fallback playback', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
    mockBrowser();
    Reflect.deleteProperty(window, 'SpeechRecognition');
    const { result } = renderHook(() => useConfession(vi.fn()));
    await startHook(result);

    expect(result.current.recording).toBe(true);
    expect(result.current.error).toBe('');
    act(() => { vi.advanceTimersByTime(1000); });
    act(() => result.current.stop());

    expect(MockMediaRecorder.current?.state).toBe('inactive');
    expect(result.current.audioUrl).toBe('blob:confession');
    expect(result.current.error).toBe('');
  });

  it('records only real silences longer than two seconds', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
    mockBrowser();
    const { result } = renderHook(() => useConfession(vi.fn()));
    await startHook(result);

    MockAudioContext.rms = 0;
    act(() => { vi.advanceTimersByTime(2000); frame?.(performance.now()); });
    MockAudioContext.rms = 0.2;
    act(() => { frame?.(performance.now()); });
    expect(result.current.pauses).toEqual([]);

    MockAudioContext.rms = 0;
    act(() => { frame?.(performance.now()); });
    act(() => { vi.advanceTimersByTime(2500); });
    MockAudioContext.rms = 0.2;
    act(() => { frame?.(performance.now()); });
    expect(result.current.pauses).toEqual([2.5]);
    act(() => result.current.stop());
  });

  it('shows the actual microphone permission failure in English', async () => {
    mockBrowser();
    getUserMedia.mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'));
    const { result } = renderHook(() => useConfession(vi.fn(), 'en'));
    await startHook(result);

    expect(result.current.recording).toBe(false);
    expect(result.current.error).toContain('NotAllowedError');
    expect(result.current.error).toContain('standalone browser tab');
    expect(MockMediaRecorder.current).toBeNull();
  });
});
