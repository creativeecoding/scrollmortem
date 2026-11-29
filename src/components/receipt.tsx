import { forwardRef } from 'react';
import type { Autopsy } from '@/lib/autopsy';
import { costPerIdeaFor, formatDistance, landmark, quoteFor, verdictFor } from '@/lib/autopsy';
import { dictionaries, type Lang } from '@/lib/i18n';

export const Receipt = forwardRef<HTMLDivElement, { audit: Autopsy; lang: Lang }>(function Receipt({ audit, lang }, ref) {
  const t = dictionaries[lang];
  const quote = quoteFor(audit.minutes, lang);
  const deferredTask = audit.avoidance.trim();
  return (
    <div ref={ref} className="thermal-receipt receipt-printed">
      <div className="receipt-ink" style={{ opacity: audit.inkOpacity }}>
        <div className="receipt-emblem" aria-hidden="true">✳</div>
        <h2>SCROLLMORTEM</h2>
        <p className="receipt-subtitle">{t.subtitle}</p>
        <div className="receipt-divider" />
        <div className="receipt-row"><span>{t.date}</span><span>{audit.timestamp}</span></div>
        <div className="receipt-row"><span>{t.platform}</span><span>{audit.platform.toUpperCase()}</span></div>
        <div className="receipt-row"><span>{t.status}</span><span>{t.complete}</span></div>
        <div className="receipt-divider" />
        <div className="receipt-row"><span>{t.timeSpent}</span><span>{audit.minutes} MIN</span></div>
        <div className="receipt-row"><span>{t.clipsConsumed}</span><span>{audit.videosWatched}</span></div>
        <div className="receipt-row"><span>{t.thumbDistance}</span><span>{formatDistance(audit.distance).toUpperCase()}</span></div>
        <p className="receipt-landmark">{landmark(audit.distance, lang)}</p>
        <div className="receipt-row"><span>{t.ideasSurvived}</span><span>{audit.ideasRetained}</span></div>
        <div className="receipt-row"><span>{t.costPerIdea}</span><span>{costPerIdeaFor(audit.minutes, audit.ideasRetained, lang)}</span></div>
        <div className="receipt-divider" />
        <p className="receipt-section-label">{t.whatSurvived}</p>
        {audit.ideas.length > 0 ? <ol className="surviving-ideas">{audit.ideas.map((idea, index) => <li key={`${index}-${idea}`}>{idea}</li>)}</ol> : <p className="blackout">{t.nothing}</p>}
        {audit.usedMic && audit.pauses.map((pause, index) => <div className="receipt-row silence" key={`${index}-${pause}`}><span>{t.silence} {pause.toFixed(1)}s ·····</span><span>$0.00</span></div>)}
        <div className="redacted">{t.redacted(audit.forgotten)}</div>
        <div className="receipt-divider" />
        <div className="amnesia-total"><span>{t.amnesia}</span><strong>{audit.amnesiaRate}<span>%</span></strong></div>
        <p className="receipt-verdict">{verdictFor(audit.amnesiaRate, lang)}</p>
        {deferredTask && <>
          <div className="receipt-divider" />
          <p className="receipt-section-label tip-label">{t.tip}</p>
          <p className="receipt-tip">{deferredTask}</p>
        </>}
        {quote && <blockquote className="receipt-quote"><p>"{quote.text}"</p><footer>— {quote.author} —</footer></blockquote>}
        <div className="barcode" aria-hidden="true">{Array.from({ length: 60 }, (_, index) => <i key={index} className={`bar bar-${(index * 7 + index % 3) % 4}`} />)}</div>
        <p className="receipt-footer">scrollmortem</p>
      </div>
    </div>
  );
});
