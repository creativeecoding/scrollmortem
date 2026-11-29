import { forwardRef } from 'react';
import type { Autopsy } from '@/lib/autopsy';
import { formatDistance, landmark } from '@/lib/autopsy';

export const Receipt = forwardRef<HTMLDivElement, { audit: Autopsy }>(function Receipt({ audit }, ref) {
  return (
    <div ref={ref} className="thermal-receipt receipt-printed">
      <div className="receipt-ink" style={{ opacity: audit.inkOpacity }}>
        <div className="receipt-emblem" aria-hidden="true">✳</div>
        <h2>SCROLLMORTEM</h2>
        <p className="receipt-subtitle">SESSION AUTOPSY</p>
        <div className="receipt-divider" />
        <div className="receipt-row"><span>DATE</span><span>{audit.timestamp}</span></div>
        <div className="receipt-row"><span>PLATFORM</span><span>{audit.platform.toUpperCase()}</span></div>
        <div className="receipt-row"><span>STATUS</span><span>AUDIT COMPLETE</span></div>
        <div className="receipt-divider" />
        <div className="receipt-row"><span>TIME SPENT</span><span>{audit.minutes} MIN</span></div>
        <div className="receipt-row"><span>EST. CLIPS CONSUMED</span><span>{audit.videosWatched}</span></div>
        <div className="receipt-row"><span>THUMB DISTANCE</span><span>{formatDistance(audit.distance).toUpperCase()}</span></div>
        <p className="receipt-landmark">{landmark(audit.distance)}</p>
        <div className="receipt-row"><span>IDEAS SURVIVED</span><span>{audit.ideasRetained}</span></div>
        <div className="receipt-row"><span>COST PER IDEA</span><span>{audit.costPerIdea}</span></div>
        <div className="receipt-divider" />
        <p className="receipt-section-label">WHAT SURVIVED:</p>
        {audit.ideas.length > 0 ? <ol className="surviving-ideas">{audit.ideas.map((idea, index) => <li key={`${index}-${idea}`}>{idea}</li>)}</ol> : <p className="blackout">[ TOTAL MEMORY BLACKOUT ]</p>}
        {audit.usedMic && audit.pauses.map((pause, index) => <div className="receipt-row silence" key={`${index}-${pause}`}><span>[silence {pause.toFixed(1)}s] ·····</span><span>$0.00</span></div>)}
        <div className="redacted">[ {audit.forgotten} UNRECALLED CLIPS REDACTED ]</div>
        <div className="receipt-divider" />
        <div className="amnesia-total"><span>AMNESIA RATE</span><strong>{audit.amnesiaRate}<span>%</span></strong></div>
        <p className="receipt-verdict">{audit.verdict}</p>
        <div className="receipt-divider" />
        <p className="receipt-section-label tip-label">TIP (WHAT YOU WERE AVOIDING):</p>
        <p className="receipt-tip">{audit.avoidance || '____________________________'}</p>
        <div className="barcode" aria-hidden="true">{Array.from({ length: 60 }, (_, index) => <i key={index} className={`bar bar-${(index * 7 + index % 3) % 4}`} />)}</div>
        <p className="receipt-footer">scrollmortem</p>
      </div>
    </div>
  );
});
