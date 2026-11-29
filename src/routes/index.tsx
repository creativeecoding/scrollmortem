import { createFileRoute } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ArrowDownToLine, Check, Copy, History as HistoryIcon, LockKeyhole, Mic, Play, Printer, RotateCcw, Smartphone, Square, Volume2, VolumeX } from 'lucide-react';
import { siReddit, siThreads, siTiktok, siX, siYoutube } from 'simple-icons';
import { Button } from '@/components/ui/button';
import { Receipt } from '@/components/receipt';
import { StoryCard } from '@/components/story-card';
import { HistoryDrawer } from '@/components/history-drawer';
import { calculateAutopsy, clampMinutes, DEFAULT_MINUTES, formatDistance, formatHours, landmark, MAX_MINUTES, MIN_MINUTES, SLIDER_MAX_MINUTES, type Autopsy } from '@/lib/autopsy';
import { clearStoredHistory, readHistory, saveAudit, type SavedAudit } from '@/lib/history';
import { downloadReceipt, downloadStoryCard, copyReceiptImage } from '@/lib/export-receipts';
import { playPrinterSound, playTearSound } from '@/lib/printer-sound';
import { useConfession, type Transcriber } from '@/hooks/use-confession';
import { useServerFn } from '@tanstack/react-start';
import { transcribeConfession } from '@/lib/transcribe.functions';
import { dictionaries, readLang, storeLang, type Lang } from '@/lib/i18n';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'Scrollmortem — Doomscrolling session audit' },
    { name: 'description', content: 'Measure a scrolling session, record what you remember, and print a local thermal-style audit receipt.' },
    { property: 'og:title', content: 'Scrollmortem — Doomscrolling session audit' },
    { property: 'og:description', content: 'A compact attention audit with voice recall, thermal receipt exports, and on-device history.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Index,
});

const platforms = [
  { name: 'TikTok', icon: siTiktok, brand: '#000000' },
  { name: 'Instagram', icon: { path: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z' }, brand: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)' },
  { name: 'YouTube', icon: siYoutube, brand: '#FF0000' },
  { name: 'X', icon: siX, brand: '#000000' },
  { name: 'Reddit', icon: siReddit, brand: '#FF4500' },
  { name: 'Threads', icon: siThreads, brand: '#000000' },
];
const presets = [30, 60, 120, 240, 360];

type ExportKind = 'receipt' | 'story' | 'copy';

function Index() {
  const [platform, setPlatform] = useState('TikTok');
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [minuteDraft, setMinuteDraft] = useState(String(DEFAULT_MINUTES));
  const [text, setText] = useState('');
  const [avoidance, setAvoidance] = useState('');
  const [audit, setAudit] = useState<SavedAudit | null>(null);
  const [history, setHistory] = useState<SavedAudit[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [exporting, setExporting] = useState<ExportKind | null>(null);
  const [exportError, setExportError] = useState('');
  const [copied, setCopied] = useState(false);
  const [tearing, setTearing] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const storyPaperRef = useRef<HTMLDivElement>(null);
  const stationRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [lang, setLang] = useState<Lang>('en');
  const t = dictionaries[lang];
  const transcribeFn = useServerFn(transcribeConfession);
  const transcribe = useCallback<Transcriber>(async (blob, mimeType) => {
    const audio = await blobToBase64(blob);
    const result = await transcribeFn({ data: { audio, mimeType, lang } });
    return result.error ? null : result.text;
  }, [transcribeFn, lang]);
  const confession = useConfession(setText, lang, transcribe);
  const live = calculateAutopsy(minutes, text);
  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  useEffect(() => { setHistory(readHistory()); setLang(readLang()); }, []);
  const chooseLang = (next: Lang) => { setLang(next); storeLang(next); };

  const changeMinutes = (value: number) => {
    const clamped = clampMinutes(value);
    setMinutes(clamped);
    setMinuteDraft(String(clamped));
  };
  const scrollTo = (element: HTMLElement | null) => {
    element?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  };
  const generate = () => {
    const sessionMinutes = clampMinutes(Number(minuteDraft));
    changeMinutes(sessionMinutes);
    const completed: Autopsy = {
      ...calculateAutopsy(sessionMinutes, text),
      platform,
      avoidance: avoidance.trim(),
      pauses: [...confession.pauses],
      usedMic: confession.usedMic,
      timestamp: new Date().toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }),
    };
    const saved = saveAudit(completed);
    setHistory(saved.history);
    setAudit(saved.entry);
    setExportError('');
    playPrinterSound(muted);
    requestAnimationFrame(() => scrollTo(stationRef.current));
  };
  const reprint = (entry: SavedAudit) => {
    setAudit(entry);
    setExportError('');
    setHistoryOpen(false);
    playPrinterSound(muted);
    requestAnimationFrame(() => scrollTo(stationRef.current));
  };
  const runExport = async (kind: ExportKind) => {
    if (!audit) return;
    setExporting(kind);
    setExportError('');
    try {
      if (kind === 'copy') {
        if (!receiptRef.current) return;
        const ok = await copyReceiptImage(receiptRef.current);
        if (!ok) { setExportError(t.clipboardUnsupported); return; }
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } else if (kind === 'receipt') {
        if (!receiptRef.current) return;
        await downloadReceipt(receiptRef.current);
      } else {
        if (!storyRef.current || !storyPaperRef.current) return;
        await downloadStoryCard(storyRef.current, storyPaperRef.current);
      }
    } catch {
      setExportError(t.exportFailed);
    } finally {
      setExporting(null);
    }
  };
  const reset = () => {
    confession.reset();
    setAudit(null);
    setText('');
    setAvoidance('');
    setPlatform('TikTok');
    changeMinutes(DEFAULT_MINUTES);
    setExportError('');
    scrollTo(formRef.current);
  };
  const tearAndRestart = () => {
    if (tearing) return;
    playTearSound(muted);
    setTearing(true);
    window.setTimeout(() => {
      confession.reset();
      setAudit(null);
      setText('');
      setAvoidance('');
      setExportError('');
      setTearing(false);
      scrollTo(formRef.current);
    }, 380);
  };
  const submitOnShortcut = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      if (!confession.recording) formRef.current?.requestSubmit();
    }
  };
  const clearHistory = () => {
    clearStoredHistory();
    setHistory([]);
  };

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <div className="wordmark">scrollmortem</div>
          <div className="header-controls">
            <div className="lang-toggle" role="group" aria-label={t.language}>
              {(['en', 'ro'] as const).map((code) => <button key={code} type="button" aria-pressed={lang === code} onClick={() => chooseLang(code)}>{code.toUpperCase()}</button>)}
            </div>
            <Button type="button" variant="ghost" size="icon" className="header-icon-button" aria-label={muted ? t.unmute : t.mute} aria-pressed={muted} title={muted ? t.unmute : t.mute} onClick={() => setMuted((value) => !value)}>
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
            <Button type="button" variant="ghost" className="history-button" onClick={() => setHistoryOpen(true)}><HistoryIcon />{t.history} ({history.length})</Button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <h1 className="app-headline">{t.headlineA} <span>{t.headlineB}</span></h1>
        <form ref={formRef} className="console-card" onSubmit={(event) => { event.preventDefault(); generate(); }}>
          <span className="field-label" id="platform-label">{t.platform}</span>
          <div className="platform-keys" role="group" aria-labelledby="platform-label">
            {platforms.map(({ name, icon, brand }) => (
              <button key={name} type="button" className="platform-key" aria-label={name} aria-pressed={platform === name} style={{ '--brand': brand } as CSSProperties} onClick={() => setPlatform(name)}>
                {name === 'TikTok' ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} fill="#25F4EE" transform="translate(-0.7 -0.5)" /><path d={icon.path} fill="#FE2C55" transform="translate(0.7 0.5)" /><path d={icon.path} fill="#FFFFFF" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} /></svg>
                )}
                <span className="key-tooltip" aria-hidden="true">{name}</span>
              </button>
            ))}
          </div>

          <div className="minutes-heading">
            <label className="field-label" htmlFor="minutes">{t.minutesScrolled}</label>
            <div className="minute-input-wrap"><input id="minutes" className="minute-input" type="number" min={MIN_MINUTES} max={MAX_MINUTES} value={minuteDraft} onChange={(event) => { setMinuteDraft(event.target.value); if (event.target.value !== '') setMinutes(clampMinutes(Number(event.target.value))); }} onBlur={() => changeMinutes(Number(minuteDraft))} />min{minutes >= 60 && <span className="hour-readout">({formatHours(minutes)})</span>}</div>
          </div>
          <div className="preset-row">
            {presets.map((value) => <button key={value} type="button" className="preset-pill" aria-pressed={minutes === value} onClick={() => changeMinutes(value)}>{value < 60 ? `${value}m` : `${value / 60}h`}</button>)}
          </div>
          <input className="minutes-slider" type="range" aria-label="Minutes scrolled slider" min={MIN_MINUTES} max={SLIDER_MAX_MINUTES} value={Math.min(minutes, SLIDER_MAX_MINUTES)} onChange={(event) => changeMinutes(Number(event.target.value))} style={{ '--fill': `${((Math.min(minutes, SLIDER_MAX_MINUTES) - MIN_MINUTES) / (SLIDER_MAX_MINUTES - MIN_MINUTES)) * 100}%` } as CSSProperties} />
          <div className="telemetry-strip" aria-live="polite">
            <div><span>{t.estClips}</span><strong>{minutes * 2}</strong></div>
            <div><span>{t.odometer}</span><strong>{formatDistance(minutes * 12)}</strong><small>{landmark(minutes * 12, lang)}</small></div>
          </div>

          <div className="console-divider" />
          <Button type="button" variant="confession" data-recording={confession.recording} onClick={confession.recording ? confession.stop : confession.start}>
            <span className="mic-dot">{confession.recording ? <Square /> : <Mic />}</span><span>{confession.recording ? t.listening : t.startConfession}</span>
            {confession.recording && <span className="audio-level" aria-hidden="true"><span style={{ transform: `scaleX(${Math.max(0.03, confession.audioLevel)})` }} /></span>}
            <span className="countdown"><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" strokeDasharray="81.7" strokeDashoffset={81.7 * (1 - confession.remaining / 15)} /></svg>{confession.remaining}s</span>
          </Button>
          {confession.transcribing && <p role="status" className="transcribing-note">{t.transcribing}</p>}
          {confession.error && <p role="status" className="voice-error">{confession.error}</p>}
          {confession.audioUrl && <div className="confession-playback"><span><Play />{t.playConfession}</span><audio controls preload="metadata" src={confession.audioUrl} aria-label={t.playConfession} /></div>}
          <textarea onKeyDown={submitOnShortcut} aria-label={t.recallPlaceholder} rows={2} className="confession-textarea" value={text} onChange={(event) => setText(event.target.value)} placeholder={t.recallPlaceholder} />
          <div className="textarea-note"><span>{t.rule}</span><span aria-live="polite">{t.ideasRecalled(live.ideasRetained)}</span></div>
          <input id="avoidance" onKeyDown={submitOnShortcut} aria-label={t.avoidPlaceholder} className="avoidance-input" placeholder={t.avoidPlaceholder} value={avoidance} onChange={(event) => setAvoidance(event.target.value)} />
          <Button type="submit" variant="autopsy" disabled={confession.recording || confession.transcribing}><Printer />{t.print}</Button>
          <div className="privacy-note"><LockKeyhole />{t.privacy}</div>
        </form>

        {audit && <section ref={stationRef} className="receipt-station" data-tearing={tearing} aria-label={t.sessionReceipt}>
          <div className="printer-unit">
            <div className="receipt-feed" key={audit.id}><Receipt ref={receiptRef} audit={audit} lang={lang} /></div>
          </div>
          {(
            <div className="receipt-actions">
              <div className="export-grid">
                <Button type="button" variant="receipt" onClick={() => void runExport('receipt')} disabled={exporting !== null}><ArrowDownToLine />{exporting === 'receipt' ? t.preparing : t.download}</Button>
                <Button type="button" variant="receipt" onClick={() => void runExport('story')} disabled={exporting !== null}><Smartphone />{exporting === 'story' ? t.rendering : t.story}</Button>
                <Button type="button" variant="receipt" onClick={() => void runExport('copy')} disabled={exporting !== null}>{copied ? <Check /> : <Copy />}{exporting === 'copy' ? t.copying : copied ? t.copied : t.copy}</Button>
              </div>
              <Button type="button" variant="ghost" className="new-audit-button" onClick={tearAndRestart} disabled={tearing}><RotateCcw />{t.tear}</Button>
              {exportError && <p role="alert" className="download-error">{exportError}</p>}
            </div>
          )}
        </section>}
      </main>

      {audit && <StoryCard ref={storyRef} audit={audit} paperRef={storyPaperRef} lang={lang} />}
      <HistoryDrawer open={historyOpen} history={history} onClose={closeHistory} onSelect={reprint} onClear={clearHistory} lang={lang} />
    </>
  );
}

function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => { const value = String(reader.result); resolve(value.slice(value.indexOf(',') + 1)); };
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.readAsDataURL(blob);
  });
}
