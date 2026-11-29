import { createFileRoute } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, AudioLines, Clapperboard, Fingerprint, History as HistoryIcon, Instagram, LockKeyhole, Mic, Printer, RotateCcw, Smartphone, Square, Volume2, VolumeX, X, Youtube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Receipt } from '@/components/receipt';
import { StoryCard } from '@/components/story-card';
import { HistoryDrawer } from '@/components/history-drawer';
import { calculateAutopsy, clampMinutes, DEFAULT_MINUTES, landmark, type Autopsy } from '@/lib/autopsy';
import { clearStoredHistory, readHistory, saveAudit, type SavedAudit } from '@/lib/history';
import { downloadReceipt, downloadStoryCard } from '@/lib/export-receipts';
import { playPrinterSound } from '@/lib/printer-sound';
import { useConfession } from '@/hooks/use-confession';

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
  { name: 'TikTok', Icon: AudioLines },
  { name: 'Instagram Reels', Icon: Instagram },
  { name: 'YouTube Shorts', Icon: Youtube },
  { name: 'X', Icon: X },
];

type ExportKind = 'receipt' | 'story';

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
  const receiptRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const storyPaperRef = useRef<HTMLDivElement>(null);
  const stationRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const confession = useConfession(setText);
  const live = calculateAutopsy(minutes, text);
  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  useEffect(() => setHistory(readHistory()), []);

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
      if (kind === 'receipt') {
        if (!receiptRef.current) return;
        await downloadReceipt(receiptRef.current);
      } else {
        if (!storyRef.current || !storyPaperRef.current) return;
        await downloadStoryCard(storyRef.current, storyPaperRef.current);
      }
    } catch {
      setExportError('Export failed. Try again.');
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
  const clearHistory = () => {
    clearStoredHistory();
    setHistory([]);
  };

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <div className="wordmark"><Printer strokeWidth={1.7} />scrollmortem</div>
          <div className="header-controls">
            <Button type="button" variant="ghost" size="icon" className="header-icon-button" aria-label={muted ? 'Unmute printer sound' : 'Mute printer sound'} aria-pressed={muted} title={muted ? 'Unmute printer sound' : 'Mute printer sound'} onClick={() => setMuted((value) => !value)}>
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
            <Button type="button" variant="ghost" className="history-button" onClick={() => setHistoryOpen(true)}><HistoryIcon />History ({history.length})</Button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <form ref={formRef} className="audit-form" onSubmit={(event) => { event.preventDefault(); generate(); }}>
          <section className="form-step">
            <div className="step-heading"><span className="step-number">01 /</span><h2>Session</h2><span className="step-meta">INPUT</span></div>
            <span className="field-label" id="platform-label">PLATFORM</span>
            <div className="platforms" role="group" aria-labelledby="platform-label">
              {platforms.map(({ name, Icon }) => <Button key={name} type="button" variant="platform" aria-pressed={platform === name} onClick={() => setPlatform(name)}><Icon strokeWidth={1.7} />{name}{platform === name && <span className="selected-dot" />}</Button>)}
            </div>
            <div className="minutes-heading"><label className="field-label" htmlFor="minutes">MINUTES SCROLLED</label><div className="minute-input-wrap"><input id="minutes" className="minute-input" type="number" min={5} max={180} value={minuteDraft} onChange={(event) => { setMinuteDraft(event.target.value); if (event.target.value !== '') setMinutes(clampMinutes(Number(event.target.value))); }} onBlur={() => changeMinutes(Number(minuteDraft))} />min</div></div>
            <input className="minutes-slider" type="range" aria-label="Minutes scrolled slider" min={5} max={180} value={minutes} onChange={(event) => changeMinutes(Number(event.target.value))} />
            <div className="range-labels"><span>5 MIN</span><span>180 MIN</span></div>
            <div className="telemetry" aria-live="polite">
              <div><div className="telemetry-label"><Clapperboard />EST. CLIPS</div><strong>{minutes * 2} <span>clips</span></strong><small>1 clip / 30 sec</small></div>
              <div><div className="telemetry-label"><Fingerprint />THUMB ODOMETER</div><strong>{minutes * 12} <span>meters</span></strong><small>{landmark(minutes * 12)}</small></div>
            </div>
          </section>

          <section className="form-step">
            <div className="step-heading"><span className="step-number">02 /</span><h2>Recall</h2><span className="step-meta">15 SEC</span></div>
            <p className="confession-prompt">Record for up to 15 seconds or type below. Separate entries with commas or new lines.</p>
            <Button type="button" variant="confession" data-recording={confession.recording} onClick={confession.recording ? confession.stop : confession.start}>
              {confession.recording ? <Square /> : <Mic />}<span>{confession.recording ? 'Finish Confession' : 'Start 15s Confession'}</span>
              <span className="countdown"><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" strokeDasharray="81.7" strokeDashoffset={81.7 * (1 - confession.remaining / 15)} /></svg>{confession.remaining}s</span>
            </Button>
            {confession.error && <p role="status" className="voice-error">{confession.error}</p>}
            <textarea aria-label="What you remember" className="confession-textarea" value={text} onChange={(event) => setText(event.target.value)} placeholder="Recalled clips, separated by commas or new lines" />
            <div className="textarea-note"><span>MIN. 2 WORDS PER ENTRY</span><span aria-live="polite">{live.ideasRetained} {live.ideasRetained === 1 ? 'idea' : 'ideas'} recalled</span></div>
            <label htmlFor="avoidance" className="avoidance-label">What were you avoiding doing? <span>(Optional)</span></label>
            <input id="avoidance" className="avoidance-input" placeholder="Task or activity" value={avoidance} onChange={(event) => setAvoidance(event.target.value)} />
            <Button type="submit" variant="autopsy" disabled={confession.recording}><Printer />Run Post-Mortem<ArrowRight /></Button>
            <div className="privacy-note"><LockKeyhole />History is stored on this device only.</div>
          </section>
        </form>

        <section ref={stationRef} className="receipt-station" aria-label="Session receipt">
          <div className="step-heading"><span className="step-number">03 /</span><h2>Receipt</h2><span className="step-meta">THERMAL</span></div>
          <div className="printer-unit">
            <div className="printer-slot" aria-hidden="true"><span /></div>
            {!audit && <div className="blank-paper" aria-hidden="true" />}
            {audit && <div className="receipt-feed" key={audit.id}><Receipt ref={receiptRef} audit={audit} /></div>}
          </div>
          {audit && (
            <div className="receipt-actions">
              <div className="export-grid">
                <Button type="button" variant="receipt" onClick={() => void runExport('receipt')} disabled={exporting !== null}><ArrowDownToLine />{exporting === 'receipt' ? 'Preparing PNG…' : 'Download Receipt'}</Button>
                <Button type="button" variant="receipt" onClick={() => void runExport('story')} disabled={exporting !== null}><Smartphone />{exporting === 'story' ? 'Rendering 9:16…' : 'Story Card (9:16)'}</Button>
              </div>
              <Button type="button" variant="ghost" className="new-audit-button" onClick={reset}><RotateCcw />New Audit</Button>
              {exportError && <p role="alert" className="download-error">{exportError}</p>}
            </div>
          )}
        </section>
      </main>

      {audit && <StoryCard ref={storyRef} audit={audit} paperRef={storyPaperRef} />}
      <HistoryDrawer open={historyOpen} history={history} onClose={closeHistory} onSelect={reprint} onClear={clearHistory} />
    </>
  );
}
