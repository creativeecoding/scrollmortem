import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useConfession } from '@/hooks/use-confession';

class MockMediaRecorder {
  static current: MockMediaRecorder | null = null;
  state = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  static isTypeSupported(type: string) { return type === 'audio/mp4'; }
  constructor(readonly stream: MediaStream, options?: { mimeType?: string }) { this.mimeType = options?.mimeType ?? 'audio/webm'; MockMediaRecorder.current = this; }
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
  MockMediaRecorder.current = null;
  MockAudioContext.rms = 0.2;
  frame = null;
});

describe('voice confession', () => {
  it('records for the full 15 seconds, then sends the audio with the browser mime type', async () => {
    vi.useFakeTimers();
    mockBrowser();
    const transcribe = vi.fn().mockResolvedValue('rețetă de paste, cățel golden retriever');
    const onTranscript = vi.fn();
    const { result } = renderHook(() => useConfession(onTranscript, 'ro', transcribe));
    await startHook(result);
    expect(result.current.recording).toBe(true);
    await act(async () => { vi.advanceTimersByTime(14_000); });
    expect(result.current.recording).toBe(true);
    await act(async () => { vi.advanceTimersByTime(1_200); await Promise.resolve(); await Promise.resolve(); });
    expect(result.current.recording).toBe(false);
    expect(transcribe).toHaveBeenCalledWith(expect.any(Blob), 'audio/mp4');
    expect(onTranscript).toHaveBeenCalledWith('rețetă de paste, cățel golden retriever');
    expect(result.current.transcribing).toBe(false);
  });

  it('stops early on demand and transcribes immediately', async () => {
    mockBrowser();
    const transcribe = vi.fn().mockResolvedValue('vlog din Italia');
    const { result } = renderHook(() => useConfession(vi.fn(), 'en', transcribe));
    await startHook(result);
    await act(async () => { result.current.stop(); await Promise.resolve(); });
    expect(transcribe).toHaveBeenCalledTimes(1);
  });

  it('offers playback and a message when transcription fails', async () => {
    mockBrowser();
    const transcribe = vi.fn().mockResolvedValue(null);
    const { result } = renderHook(() => useConfession(vi.fn(), 'en', transcribe));
    await startHook(result);
    await act(async () => { result.current.stop(); await Promise.resolve(); await Promise.resolve(); });
    expect(result.current.audioUrl).toBe('blob:confession');
    expect(result.current.error).toMatch(/Transcription failed/);
  });

  it('records only real silences longer than two seconds', async () => {
    vi.useFakeTimers();
    mockBrowser();
    MockAudioContext.rms = 0;
    const { result } = renderHook(() => useConfession(vi.fn(), 'en', vi.fn().mockResolvedValue('')));
    await startHook(result);
    await act(async () => { vi.advanceTimersByTime(1_500); });
    MockAudioContext.rms = 0.2;
    act(() => { frame?.(performance.now()); });
    expect(result.current.pauses).toEqual([]);
    MockAudioContext.rms = 0;
    act(() => { frame?.(performance.now()); });
    await act(async () => { vi.advanceTimersByTime(2_500); });
    MockAudioContext.rms = 0.2;
    act(() => { frame?.(performance.now()); });
    expect(result.current.pauses).toEqual([2.5]);
  });

  it('shows the actual microphone permission failure in English', async () => {
    mockBrowser();
    getUserMedia.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    const { result } = renderHook(() => useConfession(vi.fn(), 'en'));
    await startHook(result);
    expect(result.current.recording).toBe(false);
    expect(result.current.error).toMatch(/NotAllowedError/);
  });
});
