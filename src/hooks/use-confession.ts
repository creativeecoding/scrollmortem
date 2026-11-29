import { useCallback, useEffect, useRef, useState } from 'react';
import { dictionaries, type Lang } from '@/lib/i18n';

const CONFESSION_SECONDS = 15;
const SILENCE_THRESHOLD = 0.02;
const SILENCE_SECONDS = 2;

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { resultIndex: number; results: { length: number; [index: number]: SpeechResult } };
type Recognition = {
  continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
  webkitAudioContext?: typeof AudioContext;
};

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

export function useConfession(onTranscript: (text: string) => void, lang: Lang = 'en') {
  const t = dictionaries[lang];
  const [recording, setRecording] = useState(false);
  const [remaining, setRemaining] = useState(CONFESSION_SECONDS);
  const [error, setError] = useState('');
  const [usedMic, setUsedMic] = useState(false);
  const [pauses, setPauses] = useState<number[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [audioUrl, setAudioUrl] = useState('');
  const recognition = useRef<Recognition | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const mediaStream = useRef<MediaStream | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const animationFrame = useRef<number | null>(null);
  const audioUrlRef = useRef('');
  const active = useRef(false);
  const session = useRef(0);
  const speechAvailable = useRef(false);
  const speechBlocked = useRef(false);
  const silenceStartedAt = useRef<number | null>(null);

  const revokePlayback = useCallback(() => {
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = '';
  }, []);

  const haltCapture = useCallback((abortSpeech = false) => {
    active.current = false;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (animationFrame.current !== null) cancelAnimationFrame(animationFrame.current);
    animationFrame.current = null;
    const speech = recognition.current;
    recognition.current = null;
    if (speech) {
      try { if (abortSpeech) speech.abort(); else speech.stop(); } catch { /* already stopped */ }
    }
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
    haltCapture(true);
    revokePlayback();
  }, [haltCapture, revokePlayback]);

  const start = useCallback(() => {
    if (active.current) return;
    session.current += 1;
    const id = session.current;
    haltCapture(true);
    active.current = true;
    speechBlocked.current = false;
    silenceStartedAt.current = null;
    revokePlayback();
    setError('');
    setPauses([]);
    setRemaining(CONFESSION_SECONDS);
    setUsedMic(false);
    setAudioUrl('');
    setAudioLevel(0);
    setRecording(true);

    // Start speech directly from the click. Audio capture below remains independent.
    const speechWindow = window as SpeechWindow;
    const Constructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    speechAvailable.current = Boolean(Constructor);
    if (Constructor) {
      const instance = new Constructor();
      recognition.current = instance;
      instance.continuous = true;
      instance.interimResults = true;
      instance.lang = lang === 'ro' ? 'ro-RO' : 'en-US';
      let confirmed = '';
      instance.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (!result) continue;
          if (result.isFinal) confirmed += `${result[0].transcript.trim()}, `;
          else interim += result[0].transcript;
        }
        onTranscript(confirmed + interim);
      };
      instance.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') speechBlocked.current = true;
      };
      instance.onend = () => {
        if (!active.current || session.current !== id || speechBlocked.current) return;
        try { instance.start(); } catch { /* a later onend can retry while audio continues */ }
      };
      try { instance.start(); } catch { speechBlocked.current = true; }
    }

    const fail = (reason: unknown) => {
      if (session.current !== id) return;
      haltCapture(true);
      setRecording(false);
      setRemaining(CONFESSION_SECONDS);
      setUsedMic(false);
      setAudioLevel(0);
      setError(microphoneErrorMessage(reason, lang));
    };

    if (!navigator.mediaDevices?.getUserMedia) {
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

      if (typeof MediaRecorder !== 'undefined') {
        try {
          const recorder = new MediaRecorder(stream);
          const chunks: Blob[] = [];
          mediaRecorder.current = recorder;
          recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
          recorder.onstop = () => {
            if (session.current !== id || speechAvailable.current || chunks.length === 0) return;
            revokePlayback();
            const url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
            audioUrlRef.current = url;
            setAudioUrl(url);
          };
          recorder.start(250);
        } catch { /* speech and the live meter can still use the stream */ }
      }

      try {
        const Context = window.AudioContext ?? (window as SpeechWindow).webkitAudioContext;
        if (Context) {
          const context = new Context();
          audioContext.current = context;
          const analyser = context.createAnalyser();
          analyser.fftSize = 512;
          context.createMediaStreamSource(stream).connect(analyser);
          const samples = new Uint8Array(analyser.fftSize);
          void context.resume().catch(() => {});
          const startedAt = performance.now();
          silenceStartedAt.current = startedAt;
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
  }, [finish, haltCapture, lang, onTranscript, recordSilence, revokePlayback]);

  const reset = useCallback(() => {
    finish();
    session.current += 1;
    haltCapture(true);
    revokePlayback();
    setUsedMic(false);
    setPauses([]);
    setRemaining(CONFESSION_SECONDS);
    setError('');
    setAudioLevel(0);
    setAudioUrl('');
    setRecording(false);
  }, [finish, haltCapture, revokePlayback]);

  return { recording, remaining, error, usedMic, pauses, audioLevel, audioUrl, start, stop: finish, reset };
}
