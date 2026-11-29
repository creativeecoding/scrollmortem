import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { summarizeHistory, type SavedAudit } from '@/lib/history';
import { dictionaries, type Lang } from '@/lib/i18n';

type HistoryDrawerProps = {
  open: boolean;
  history: SavedAudit[];
  onClose: () => void;
  onSelect: (audit: SavedAudit) => void;
  onClear: () => void;
  lang: Lang;
};

export function HistoryDrawer({ open, history, onClose, onSelect, onClear, lang }: HistoryDrawerProps) {
  const t = dictionaries[lang];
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
      <button className="drawer-backdrop" aria-label={t.closeHistory} onClick={onClose} />
      <aside className="history-drawer" role="dialog" aria-modal="true" aria-labelledby="history-title">
        <div className="drawer-header">
          <div>
            <span className="drawer-kicker">{t.kicker}</span>
            <h2 id="history-title">{t.morgue}</h2>
          </div>
          <Button ref={closeRef} type="button" variant="ghost" size="icon" className="drawer-close" aria-label={t.closeHistory} onClick={onClose}><X /></Button>
        </div>

        <div className="history-summary">
          <div><span>{t.totalAudits}</span><strong>{summary.totalAudits}</strong></div>
          <div><span>{t.avgAmnesia}</span><strong>{summary.averageAmnesiaRate}%</strong></div>
          <div><span>{t.thumbDistance}</span><strong>{summary.totalDistance.toLocaleString('en-US')} m</strong></div>
          <div><span>{t.topAvoided}</span><strong className="summary-task">{summary.topAvoidedTask}</strong></div>
        </div>

        <div className="history-list" aria-label={t.pastSessions}>
          {history.length === 0 ? <p className="history-empty">{t.noAudits}</p> : history.map((audit) => (
            <button type="button" className="history-item" key={audit.id} onClick={() => onSelect(audit)}>
              <span className="history-item-top"><span>{audit.timestamp}</span><strong>{audit.amnesiaRate}%</strong></span>
              <span className="history-item-detail">{audit.platform} · {audit.minutes} min · {audit.distance} m</span>
              <span className="history-item-reprint"><RotateCcw />{t.reprint}</span>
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
          ><Trash2 />{clearArmed ? t.confirmClear : t.clear}</Button>
          {clearArmed && <button type="button" className="cancel-clear" onClick={() => setClearArmed(false)}>{t.cancel}</button>}
        </div>
      </aside>
    </div>
  );
}
