import { useCallback, useEffect, useRef, useState } from 'react';
import { dictionaries, type Lang } from '@/lib/i18n';

const CONFESSION_SECONDS = 15;
const SILENCE_THRESHOLD = 0.02;
const SILENCE_SECONDS = 2;
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/aac'];

export type Transcriber = (audio: Blob, mimeType: string) => Promise<string | null>;
type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

export function pickMimeType() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
}

function microphoneErrorMessage(error: unknown, lang: Lang) {
  const t = dictionaries[lang];
  const reason = typeof error === 'object' && error !== null && 'name' in error && typeof error.name === 'string'
    ? error.name
    : 'UnknownError';
  if (reason === 'NotAllowedError' || reason === 'SecurityError' || reason === 'PermissionDeniedError') return t.micDenied(reason);
  if (reason === 'NotFoundError' || reason === 'DevicesNotFoundError' || reason === 'OverconstrainedError') return t.micNotFound(reason);
  if (reason === 'NotReadableError' || reason === 'AbortError' || reason === 'TrackStartError') return t.micBusy(reason);
  return t.micFailed(reason);
}

export function useConfession(onTranscript: (text: string) => void, lang: Lang = 'en', transcribe?: Transcriber) {
  const t = dictionaries[lang];
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [remaining, setRemaining] = useState(CONFESSION_SECONDS);
  const [error, setError] = useState('');
  const [usedMic, setUsedMic] = useState(false);
  const [pauses, setPauses] = useState<number[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [audioUrl, setAudioUrl] = useState('');
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const mediaStream = useRef<MediaStream | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const animationFrame = useRef<number | null>(null);
  const audioUrlRef = useRef('');
  const active = useRef(false);
  const session = useRef(0);
  const silenceStartedAt = useRef<number | null>(null);
  const latest = useRef({ onTranscript, transcribe, t });
  latest.current = { onTranscript, transcribe, t };

  const revokePlayback = useCallback(() => {
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = '';
  }, []);

  const haltCapture = useCallback(() => {
    active.current = false;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (animationFrame.current !== null) cancelAnimationFrame(animationFrame.current);
    animationFrame.current = null;
    const recorder = mediaRecorder.current;
    mediaRecorder.current = null;
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop(); } catch { /* already stopped */ }
    }
    mediaStream.current?.getTracks().forEach((track) => track.stop());
    mediaStream.current = null;
    if (audioContext.current) void audioContext.current.close().catch(() => {});
    audioContext.current = null;
  }, []);

  const recordSilence = useCallback((endedAt: number) => {
    const startedAt = silenceStartedAt.current;
    silenceStartedAt.current = null;
    if (startedAt === null) return;
    const seconds = (endedAt - startedAt) / 1000;
    if (seconds > SILENCE_SECONDS) setPauses((previous) => [...previous, Number(seconds.toFixed(1))]);
  }, []);

  const finish = useCallback(() => {
    if (!active.current) return;
    recordSilence(performance.now());
    haltCapture();
    setRecording(false);
    setAudioLevel(0);
  }, [haltCapture, recordSilence]);

  useEffect(() => () => {
    session.current += 1;
    haltCapture();
    revokePlayback();
  }, [haltCapture, revokePlayback]);

  const handleRecording = useCallback(async (id: number, blob: Blob, mimeType: string) => {
    const showPlayback = () => {
      revokePlayback();
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      setAudioUrl(url);
    };
    const { transcribe: run } = latest.current;
    if (!run) { showPlayback(); return; }
    setTranscribing(true);
    try {
      const text = await run(blob, mimeType);
      if (session.current !== id) return;
      if (text === null) { setError(latest.current.t.transcribeFailed); showPlayback(); return; }
      if (text) latest.current.onTranscript(text);
    } catch {
      if (session.current === id) { setError(latest.current.t.transcribeFailed); showPlayback(); }
    } finally {
      if (session.current === id) setTranscribing(false);
    }
  }, [revokePlayback]);

  const start = useCallback(() => {
    if (active.current) return;
    session.current += 1;
    const id = session.current;
    haltCapture();
    active.current = true;
    silenceStartedAt.current = null;
    revokePlayback();
    setError('');
    setPauses([]);
    setRemaining(CONFESSION_SECONDS);
    setUsedMic(false);
    setAudioUrl('');
    setAudioLevel(0);
    setTranscribing(false);
    setRecording(true);

    const fail = (reason: unknown) => {
      if (session.current !== id) return;
      haltCapture();
      setRecording(false);
      setRemaining(CONFESSION_SECONDS);
      setUsedMic(false);
      setAudioLevel(0);
      setError(microphoneErrorMessage(reason, lang));
    };

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      fail(new DOMException('Microphone capture is unavailable', 'NotSupportedError'));
      return;
    }

    let request: Promise<MediaStream>;
    try { request = navigator.mediaDevices.getUserMedia({ audio: true }); } catch (reason) { fail(reason); return; }
    void request.then((stream) => {
      if (!active.current || session.current !== id) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      mediaStream.current = stream;
      setUsedMic(true);

      try {
        const preferred = pickMimeType();
        const recorder = preferred ? new MediaRecorder(stream, { mimeType: preferred }) : new MediaRecorder(stream);
        const chunks: Blob[] = [];
        mediaRecorder.current = recorder;
        recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
        recorder.onstop = () => {
          if (session.current !== id || chunks.length === 0) return;
          const mimeType = recorder.mimeType || preferred || chunks[0]?.type || 'audio/webm';
          void handleRecording(id, new Blob(chunks, { type: mimeType }), mimeType);
        };
        recorder.start(250);
      } catch (reason) { fail(reason); return; }

      try {
        const Context = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
        if (Context) {
          const context = new Context();
          audioContext.current = context;
          const analyser = context.createAnalyser();
          analyser.fftSize = 512;
          context.createMediaStreamSource(stream).connect(analyser);
          const samples = new Uint8Array(analyser.fftSize);
          void context.resume().catch(() => {});
          silenceStartedAt.current = performance.now();
          const sample = () => {
            if (!active.current || session.current !== id) return;
            analyser.getByteTimeDomainData(samples);
            let squares = 0;
            for (const value of samples) {
              const centered = (value - 128) / 128;
              squares += centered * centered;
            }
            const rms = Math.sqrt(squares / samples.length);
            const now = performance.now();
            if (rms <= SILENCE_THRESHOLD) {
              if (silenceStartedAt.current === null) silenceStartedAt.current = now;
            } else {
              recordSilence(now);
            }
            setAudioLevel(Math.min(1, rms * 6));
            animationFrame.current = requestAnimationFrame(sample);
          };
          sample();
        }
      } catch { /* recording still works without a visual meter */ }

      const startedAt = performance.now();
      if (silenceStartedAt.current === null) silenceStartedAt.current = startedAt;
      timer.current = setInterval(() => {
        const left = Math.max(0, CONFESSION_SECONDS - Math.floor((performance.now() - startedAt) / 1000));
        setRemaining(left);
        if (left === 0) finish();
      }, 100);
    }).catch(fail);
  }, [finish, haltCapture, handleRecording, lang, recordSilence, revokePlayback]);

  const reset = useCallback(() => {
    finish();
    session.current += 1;
    haltCapture();
    revokePlayback();
    setUsedMic(false);
    setPauses([]);
    setRemaining(CONFESSION_SECONDS);
    setError('');
    setAudioLevel(0);
    setAudioUrl('');
    setTranscribing(false);
    setRecording(false);
  }, [finish, haltCapture, revokePlayback]);

  return { recording, transcribing, remaining, error, usedMic, pauses, audioLevel, audioUrl, start, stop: finish, reset };
}
