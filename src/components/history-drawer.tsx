import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { summarizeHistory, type SavedAudit } from '@/lib/history';

type HistoryDrawerProps = {
  open: boolean;
  history: SavedAudit[];
  onClose: () => void;
  onSelect: (audit: SavedAudit) => void;
  onClear: () => void;
};

export function HistoryDrawer({ open, history, onClose, onSelect, onClear }: HistoryDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [clearArmed, setClearArmed] = useState(false);
  const summary = summarizeHistory(history);

  useEffect(() => {
    if (!open) return;
    setClearArmed(false);
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="drawer-layer">
      <button className="drawer-backdrop" aria-label="Close history" onClick={onClose} />
      <aside className="history-drawer" role="dialog" aria-modal="true" aria-labelledby="history-title">
        <div className="drawer-header">
          <div>
            <span className="drawer-kicker">LOCAL SESSION HISTORY</span>
            <h2 id="history-title">Morgue</h2>
          </div>
          <Button ref={closeRef} type="button" variant="ghost" size="icon" className="drawer-close" aria-label="Close history" onClick={onClose}><X /></Button>
        </div>

        <div className="history-summary">
          <div><span>TOTAL AUDITS</span><strong>{summary.totalAudits}</strong></div>
          <div><span>AVG. AMNESIA</span><strong>{summary.averageAmnesiaRate}%</strong></div>
          <div><span>THUMB DISTANCE</span><strong>{summary.totalDistance.toLocaleString('en-US')} m</strong></div>
          <div><span>TOP AVOIDED TASK</span><strong className="summary-task">{summary.topAvoidedTask}</strong></div>
        </div>

        <div className="history-list" aria-label="Past sessions">
          {history.length === 0 ? <p className="history-empty">No completed audits.</p> : history.map((audit) => (
            <button type="button" className="history-item" key={audit.id} onClick={() => onSelect(audit)}>
              <span className="history-item-top"><span>{audit.timestamp}</span><strong>{audit.amnesiaRate}%</strong></span>
              <span className="history-item-detail">{audit.platform} · {audit.minutes} min · {audit.distance} m</span>
              <span className="history-item-reprint"><RotateCcw />REPRINT</span>
            </button>
          ))}
        </div>

        <div className="drawer-footer">
          <Button
            type="button"
            variant="ghost"
            className={clearArmed ? 'clear-history armed' : 'clear-history'}
            disabled={history.length === 0}
            onClick={() => {
              if (!clearArmed) { setClearArmed(true); return; }
              onClear();
              setClearArmed(false);
            }}
          ><Trash2 />{clearArmed ? 'Confirm Clear History' : 'Clear History'}</Button>
          {clearArmed && <button type="button" className="cancel-clear" onClick={() => setClearArmed(false)}>Cancel</button>}
        </div>
      </aside>
    </div>
  );
}
