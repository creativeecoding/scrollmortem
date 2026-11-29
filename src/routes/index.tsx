import { createFileRoute } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDownToLine, History as HistoryIcon, LockKeyhole, Mic, Printer, RotateCcw, Smartphone, Square, Volume2, VolumeX } from 'lucide-react';
import { siInstagram, siReddit, siThreads, siTiktok, siX, siYoutube } from 'simple-icons';
import { Button } from '@/components/ui/button';
import { Receipt } from '@/components/receipt';
import { StoryCard } from '@/components/story-card';
import { HistoryDrawer } from '@/components/history-drawer';
import { calculateAutopsy, clampMinutes, DEFAULT_MINUTES, formatDistance, formatHours, landmark, MAX_MINUTES, MIN_MINUTES, SLIDER_MAX_MINUTES, type Autopsy } from '@/lib/autopsy';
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
  { name: 'TikTok', icon: siTiktok, brand: '#000000' },
  { name: 'Instagram', icon: siInstagram, brand: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)' },
  { name: 'YouTube', icon: siYoutube, brand: '#FF0000' },
  { name: 'X', icon: siX, brand: '#000000' },
  { name: 'Reddit', icon: siReddit, brand: '#FF4500' },
  { name: 'Threads', icon: siThreads, brand: '#000000' },
];
const presets = [30, 60, 120, 240, 360];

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
          <div className="wordmark">scrollmortem</div>
          <div className="header-controls">
            <Button type="button" variant="ghost" size="icon" className="header-icon-button" aria-label={muted ? 'Unmute printer sound' : 'Mute printer sound'} aria-pressed={muted} title={muted ? 'Unmute printer sound' : 'Mute printer sound'} onClick={() => setMuted((value) => !value)}>
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
            <Button type="button" variant="ghost" className="history-button" onClick={() => setHistoryOpen(true)}><HistoryIcon />History ({history.length})</Button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <h1 className="app-headline">A post-mortem <span>for your attention.</span></h1>
        <form ref={formRef} className="console-card" onSubmit={(event) => { event.preventDefault(); generate(); }}>
          <span className="field-label" id="platform-label">PLATFORM</span>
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
            <label className="field-label" htmlFor="minutes">MINUTES SCROLLED</label>
            <div className="minute-input-wrap"><input id="minutes" className="minute-input" type="number" min={MIN_MINUTES} max={MAX_MINUTES} value={minuteDraft} onChange={(event) => { setMinuteDraft(event.target.value); if (event.target.value !== '') setMinutes(clampMinutes(Number(event.target.value))); }} onBlur={() => changeMinutes(Number(minuteDraft))} />min{minutes >= 60 && <span className="hour-readout">({formatHours(minutes)})</span>}</div>
          </div>
          <div className="preset-row">
            {presets.map((value) => <button key={value} type="button" className="preset-pill" aria-pressed={minutes === value} onClick={() => changeMinutes(value)}>{value < 60 ? `${value}m` : `${value / 60}h`}</button>)}
          </div>
          <input className="minutes-slider" type="range" aria-label="Minutes scrolled slider" min={MIN_MINUTES} max={SLIDER_MAX_MINUTES} value={Math.min(minutes, SLIDER_MAX_MINUTES)} onChange={(event) => changeMinutes(Number(event.target.value))} style={{ '--fill': `${((Math.min(minutes, SLIDER_MAX_MINUTES) - MIN_MINUTES) / (SLIDER_MAX_MINUTES - MIN_MINUTES)) * 100}%` } as CSSProperties} />
          <div className="telemetry-strip" aria-live="polite">
            <div><span>EST. CLIPS</span><strong>{minutes * 2}</strong></div>
            <div><span>THUMB ODOMETER</span><strong>{formatDistance(minutes * 12)}</strong><small>{landmark(minutes * 12)}</small></div>
          </div>

          <div className="console-divider" />
          <Button type="button" variant="confession" data-recording={confession.recording} onClick={confession.recording ? confession.stop : confession.start}>
            <span className="mic-dot">{confession.recording ? <Square /> : <Mic />}</span><span>{confession.recording ? 'Finish Confession' : 'Start 15s Confession'}</span>
            <span className="countdown"><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" strokeDasharray="81.7" strokeDashoffset={81.7 * (1 - confession.remaining / 15)} /></svg>{confession.remaining}s</span>
          </Button>
          {confession.error && <p role="status" className="voice-error">{confession.error}</p>}
          <textarea aria-label="What you remember" rows={2} className="confession-textarea" value={text} onChange={(event) => setText(event.target.value)} placeholder="Or type what you remember, separated by commas" />
          <div className="textarea-note"><span>MIN. 2 WORDS PER ENTRY</span><span aria-live="polite">{live.ideasRetained} {live.ideasRetained === 1 ? 'idea' : 'ideas'} recalled</span></div>
          <input id="avoidance" aria-label="What were you avoiding doing? (Optional)" className="avoidance-input" placeholder="What were you avoiding doing? (optional)" value={avoidance} onChange={(event) => setAvoidance(event.target.value)} />
          <Button type="submit" variant="autopsy" disabled={confession.recording}><Printer />Print Scrollmortem</Button>
          <div className="privacy-note"><LockKeyhole />Stored on this device only.</div>
        </form>

        {audit && <section ref={stationRef} className="receipt-station" aria-label="Session receipt">
          <div className="printer-unit">
            <div className="receipt-feed" key={audit.id}><Receipt ref={receiptRef} audit={audit} /></div>
          </div>
          {(
            <div className="receipt-actions">
              <div className="export-grid">
                <Button type="button" variant="receipt" onClick={() => void runExport('receipt')} disabled={exporting !== null}><ArrowDownToLine />{exporting === 'receipt' ? 'Preparing PNG…' : 'Download Receipt'}</Button>
                <Button type="button" variant="receipt" onClick={() => void runExport('story')} disabled={exporting !== null}><Smartphone />{exporting === 'story' ? 'Rendering 9:16…' : 'Story Card (9:16)'}</Button>
              </div>
              <Button type="button" variant="ghost" className="new-audit-button" onClick={reset}><RotateCcw />New Audit</Button>
              {exportError && <p role="alert" className="download-error">{exportError}</p>}
            </div>
          )}
        </section>}
      </main>

      {audit && <StoryCard ref={storyRef} audit={audit} paperRef={storyPaperRef} />}
      <HistoryDrawer open={historyOpen} history={history} onClose={closeHistory} onSelect={reprint} onClear={clearHistory} />
    </>
  );
}
