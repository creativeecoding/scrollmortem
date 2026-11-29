import { useEffect, useRef, useState } from 'react';
import { dictionaries, type Lang } from '@/lib/i18n';

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { resultIndex: number; results: { length: number; [index: number]: SpeechResult } };
type Recognition = {
  continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

export function useConfession(onTranscript: (text: string) => void, lang: Lang = 'en') {
  const t = dictionaries[lang];
  const [recording, setRecording] = useState(false);
  const [remaining, setRemaining] = useState(15);
  const [error, setError] = useState('');
  const [usedMic, setUsedMic] = useState(false);
  const [pauses, setPauses] = useState<number[]>([]);
  const recognition = useRef<Recognition | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPhrase = useRef(0);
  const active = useRef(false);
  const finish = () => {
    if (!active.current) return;
    active.current = false;
    const gap = (performance.now() - lastPhrase.current) / 1000;
    if (gap > 1.5) setPauses((previous) => [...previous, Number(gap.toFixed(1))]);
    if (timer.current) clearInterval(timer.current);
    recognition.current?.stop();
    setRecording(false);
  };
  useEffect(() => () => {
    active.current = false;
    if (timer.current) clearInterval(timer.current);
    recognition.current?.abort();
  }, []);

  const start = () => {
    const speechWindow = window as SpeechWindow;
    const Constructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Constructor) { setError(t.voiceUnsupported); return; }
    setError(''); setPauses([]); setRemaining(15);
    const instance = new Constructor();
    recognition.current = instance;
    instance.continuous = true; instance.interimResults = true; instance.lang = t.speech;
    let confirmed = '';
    instance.onresult = (event) => {
      const now = performance.now();
      const gap = (now - lastPhrase.current) / 1000;
      if (gap > 1.5) setPauses((previous) => [...previous, Number(gap.toFixed(1))]);
      lastPhrase.current = now;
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
      setError(event.error === 'not-allowed' ? t.micDenied : t.micStopped);
      finish();
    };
    instance.onend = () => finish();
    try {
      instance.start(); active.current = true; lastPhrase.current = performance.now();
      setUsedMic(true); setRecording(true);
      const started = performance.now();
      timer.current = setInterval(() => {
        const left = Math.max(0, 15 - Math.floor((performance.now() - started) / 1000));
        setRemaining(left);
        if (left === 0) finish();
      }, 100);
    } catch { setError(t.micFailed); }
  };
  const reset = () => { finish(); setUsedMic(false); setPauses([]); setRemaining(15); setError(''); };
  return { recording, remaining, error, usedMic, pauses, start, stop: finish, reset };
}