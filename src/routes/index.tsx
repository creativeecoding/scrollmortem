import { createFileRoute } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, AudioLines, Check, Clapperboard, Fingerprint, Instagram, LockKeyhole, Mic, Printer, RotateCcw, Square, X, Youtube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Receipt } from '@/components/receipt';
import { calculateAutopsy, clampMinutes, DEFAULT_MINUTES, landmark, type Autopsy } from '@/lib/autopsy';
import { useConfession } from '@/hooks/use-confession';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'Scrollmortem — A post-mortem for your attention' },
    { name: 'description', content: 'Audit your doomscrolling session. Confess what you remember and print a thermal receipt for your attention.' },
    { property: 'og:title', content: 'Scrollmortem — Your attention, itemized.' },
    { property: 'og:description', content: 'How much of your last scrolling session survived? Take the 15-second memory confession and print your receipt.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Index,
});

const platforms = [
  { name: 'TikTok', Icon: AudioLines },
  { name: 'Instagram Reels', Icon: Instagram },
  { name: 'YouTube Shorts', Icon: Youtube },
  { name: 'X / Twitter', Icon: X },
];

function Index() {
  const [platform, setPlatform] = useState('TikTok');
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [minuteDraft, setMinuteDraft] = useState(String(DEFAULT_MINUTES));
  const [text, setText] = useState('');
  const [avoidance, setAvoidance] = useState('');
  const [audit, setAudit] = useState<Autopsy | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const receiptRef = useRef<HTMLDivElement>(null);
  const stationRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const confession = useConfession(setText);
  const live = calculateAutopsy(minutes, text);
  const preview: Autopsy = { ...calculateAutopsy(minutes, ''), inkOpacity: 0.82, platform, timestamp: '— / — / —', avoidance: '', pauses: [], usedMic: false };

  const changeMinutes = (value: number) => { const clamped = clampMinutes(value); setMinutes(clamped); setMinuteDraft(String(clamped)); };
  const scrollTo = (element: HTMLElement | null) => { element?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }); };
  const generate = () => {
    const sessionMinutes = clampMinutes(Number(minuteDraft));
    changeMinutes(sessionMinutes);
    setAudit({ ...calculateAutopsy(sessionMinutes, text), platform, avoidance: avoidance.trim(), pauses: [...confession.pauses], usedMic: confession.usedMic, timestamp: new Date().toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) });
    setDownloadError('');
    requestAnimationFrame(() => scrollTo(stationRef.current));
  };
  const download = async () => {
    if (!receiptRef.current || !audit) return;
    setDownloading(true); setDownloadError('');
    try {
      await document.fonts.ready;
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(receiptRef.current, { pixelRatio: 3, cacheBust: true, style: { animation: 'none', transform: 'none' } });
      const link = document.createElement('a'); link.download = 'scrollmortem-receipt.png'; link.href = dataUrl; link.click();
    } catch { setDownloadError('Your receipt couldn’t download. Please try again.'); }
    finally { setDownloading(false); }
  };
  const reset = () => {
    confession.reset(); setAudit(null); setText(''); setAvoidance(''); setPlatform('TikTok'); changeMinutes(DEFAULT_MINUTES); setDownloadError(''); scrollTo(formRef.current);
  };

  return <>
    <header className="site-header">
      <div className="wordmark"><Printer strokeWidth={1.7} />scrollmortem</div>
      <div className="header-note"><span className="status-dot" />ATTENTION, ITEMIZED.</div>
    </header>
    <main className="app-main">
      <section className="introduction">
        <div className="eyebrow"><span>THE DOOMSCROLLING AMNESIA AUDIT</span></div>
        <h1>A post-mortem<br /><span>for your attention.</span></h1>
        <p>You scrolled. You saw things. But what actually stuck?<br />Let’s see what survived — and print the evidence.</p>
      </section>
      <div className="workspace">
        <form ref={formRef} className="audit-form" onSubmit={(event) => { event.preventDefault(); generate(); }}>
          <section className="form-step">
            <div className="step-heading"><span className="step-number">01 /</span><h2>The scrolling session</h2><span className="step-meta">SET THE SCENE</span></div>
            <span className="field-label" id="platform-label">WHERE DID YOU DISAPPEAR?</span>
            <div className="platforms" role="group" aria-labelledby="platform-label">
              {platforms.map(({ name, Icon }) => <Button key={name} type="button" variant="platform" aria-pressed={platform === name} onClick={() => setPlatform(name)}><Icon strokeWidth={1.7} />{name}{platform === name && <span className="selected-dot" />}</Button>)}
            </div>
            <div className="minutes-heading"><label className="field-label" htmlFor="minutes">MINUTES SCROLLED</label><div className="minute-input-wrap"><input id="minutes" className="minute-input" type="number" min={5} max={180} value={minuteDraft} onChange={(event) => { setMinuteDraft(event.target.value); if (event.target.value !== '') setMinutes(clampMinutes(Number(event.target.value))); }} onBlur={() => changeMinutes(Number(minuteDraft))} />min</div></div>
            <input className="minutes-slider" type="range" aria-label="Minutes scrolled slider" min={5} max={180} value={minutes} onChange={(event) => changeMinutes(Number(event.target.value))} />
            <div className="range-labels"><span>5 MIN</span><span>180 MIN</span></div>
            <div className="telemetry" aria-live="polite">
              <div><div className="telemetry-label"><Clapperboard />EST. CLIPS CONSUMED</div><strong>{minutes * 2} <span>clips</span></strong><small>A new one every 30 seconds.</small></div>
              <div><div className="telemetry-label"><Fingerprint />THUMB ODOMETER</div><strong>{minutes * 12} <span>meters</span></strong><small>{landmark(minutes * 12)}</small></div>
            </div>
          </section>
          <section className="form-step">
            <div className="step-heading"><span className="step-number">02 /</span><h2>The memory confession</h2><span className="step-meta">BE HONEST</span></div>
            <p className="confession-prompt"><strong>You have 15 seconds.</strong> Say or type everything you actually remember from that session. No peeking.</p>
            <Button type="button" variant="confession" data-recording={confession.recording} onClick={confession.recording ? confession.stop : confession.start}>
              {confession.recording ? <Square /> : <Mic />}<span>{confession.recording ? 'Finish confession' : 'Start 15s Confession'}</span>
              <span className="countdown"><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" strokeDasharray="81.7" strokeDashoffset={81.7 * (1 - confession.remaining / 15)} /></svg>{confession.remaining}s</span>
            </Button>
            {confession.error && <p role="status" className="voice-error">{confession.error}</p>}
            <div className="or-divider">OR, LET YOUR FINGERS CONFESS</div>
            <textarea aria-label="What you remember" className="confession-textarea" value={text} onChange={(event) => setText(event.target.value)} placeholder="Or type what you remember, separated by commas or new lines…" />
            <div className="textarea-note"><span>A joke, a recipe, a dancing dog. Anything.</span><span aria-live="polite">{live.ideasRetained} {live.ideasRetained === 1 ? 'idea' : 'ideas'} recalled</span></div>
            <label htmlFor="avoidance" className="avoidance-label">What were you avoiding doing? <span>(Optional)</span></label>
            <input id="avoidance" className="avoidance-input" placeholder="Studying, replying to an email, sleeping…" value={avoidance} onChange={(event) => setAvoidance(event.target.value)} />
            <Button type="submit" variant="autopsy" disabled={confession.recording}><Printer />Run Post-Mortem<ArrowRight /></Button>
            <div className="privacy-note"><LockKeyhole />No account. No saved confessions. Just you and the receipt.</div>
          </section>
        </form>
        <aside ref={stationRef} className="receipt-station" aria-label="Session receipt">
          <div className="preview-label">{audit ? <Check /> : <Printer />}<span>{audit ? '03 / YOUR ATTENTION, ITEMIZED' : '03 / THE EVIDENCE'}</span></div>
          <div className="printer-slot" />
          <Receipt key={audit?.timestamp ?? 'preview'} ref={receiptRef} audit={audit ?? preview} preview={!audit} />
          {audit ? <div className="receipt-actions"><Button type="button" variant="receipt" onClick={download} disabled={downloading}><ArrowDownToLine />{downloading ? 'Printing your PNG…' : 'Download Receipt (PNG)'}</Button><Button type="button" variant="ghost" onClick={reset}><RotateCcw />New Autopsy</Button>{downloadError && <p role="alert" className="download-error">{downloadError}</p>}</div> : <p className="receipt-caption">EVERY SCROLL LEAVES A TRACE.<br />YOURS WILL BE PRINTED HERE.</p>}
        </aside>
      </div>
    </main>
    <footer className="site-footer"><div className="footer-copy"><span>scrollmortem</span> / A SMALL REALITY CHECK.</div><div className="footer-copy">YOUR TIME WAS REAL. WAS THE MEMORY?</div></footer>
  </>;
}
