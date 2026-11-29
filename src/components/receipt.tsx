import { forwardRef } from 'react';
import type { Autopsy } from '@/lib/autopsy';
import { landmark } from '@/lib/autopsy';

export const Receipt = forwardRef<HTMLDivElement, { audit: Autopsy; preview?: boolean }>(function Receipt({ audit, preview = false }, ref) {
  return <div ref={ref} className={`thermal-receipt ${preview ? 'receipt-preview' : 'receipt-printed'}`}>
    <div className="receipt-ink" style={{ opacity: audit.inkOpacity }}>
      <div className="receipt-emblem" aria-hidden="true">✳</div>
      <h2>SCROLLMORTEM</h2>
      <p className="receipt-subtitle">SESSION AUTOPSY</p>
      <div className="receipt-divider" />
      <div className="receipt-row"><span>DATE</span><span>{audit.timestamp}</span></div>
      <div className="receipt-row"><span>PLATFORM</span><span>{audit.platform.toUpperCase()}</span></div>
      <div className="receipt-row"><span>STATUS</span><span>{preview ? 'AWAITING CONFESSION' : 'POST-MORTEM COMPLETE'}</span></div>
      <div className="receipt-divider" />
      <div className="receipt-row"><span>TIME SPENT</span><span>{audit.minutes} MIN</span></div>
      <div className="receipt-row"><span>EST. CLIPS CONSUMED</span><span>{audit.videosWatched}</span></div>
      <div className="receipt-row"><span>THUMB DISTANCE</span><span>{audit.distance} M</span></div>
      <p className="receipt-landmark">{landmark(audit.distance)}</p>
      <div className="receipt-row"><span>IDEAS SURVIVED</span><span>{preview ? '—' : audit.ideasRetained}</span></div>
      <div className="receipt-row"><span>COST PER IDEA</span><span>{preview ? '—' : audit.costPerIdea}</span></div>
      <div className="receipt-divider" />
      <p className="receipt-section-label">WHAT SURVIVED:</p>
      {preview ? <div className="preview-survivors"><span>YOUR MEMORIES GO HERE.</span><span>IF THERE ARE ANY.</span></div> : <>
        {audit.ideas.length > 0 ? <ol className="surviving-ideas">{audit.ideas.map((idea, index) => <li key={`${index}-${idea}`}>{idea}</li>)}</ol> : <p className="blackout">[ TOTAL MEMORY BLACKOUT ]</p>}
        {audit.usedMic && audit.pauses.map((pause, i) => <div className="receipt-row silence" key={i}><span>[silence {pause.toFixed(1)}s] ·····</span><span>$0.00</span></div>)}
        <div className="redacted">[ {audit.forgotten} UNRECALLED CLIPS REDACTED ]</div>
      </>}
      <div className="receipt-divider" />
      <div className="amnesia-total"><span>AMNESIA RATE</span><strong>{preview ? '??' : audit.amnesiaRate}<span>%</span></strong></div>
      <p className="receipt-verdict">{preview ? 'The scroll ends. The evidence remains.' : audit.verdict}</p>
      <div className="receipt-divider" />
      <p className="receipt-section-label tip-label">TIP (WHAT YOU WERE AVOIDING):</p>
      <p className="receipt-tip">{audit.avoidance || '____________________________'}</p>
      <div className="barcode" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => <i key={i} className={`bar bar-${(i * 7 + i % 3) % 4}`} />)}</div>
      <p className="receipt-footer">scrollmortem</p>
      <p className="receipt-fineprint">NO REFUNDS ON YOUR ATTENTION.</p>
    </div>
  </div>;
});