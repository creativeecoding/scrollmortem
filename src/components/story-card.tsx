import { forwardRef, type RefObject } from 'react';
import type { Autopsy } from '@/lib/autopsy';
import { Receipt } from '@/components/receipt';
import type { Lang } from '@/lib/i18n';

type StoryCardProps = {
  audit: Autopsy;
  paperRef: RefObject<HTMLDivElement | null>;
  lang: Lang;
};

export const StoryCard = forwardRef<HTMLDivElement, StoryCardProps>(function StoryCard({ audit, paperRef, lang }, ref) {
  return (
    <div ref={ref} className="story-card" aria-hidden="true">
      <span className="registration-mark registration-top-left" />
      <span className="registration-mark registration-top-right" />
      <span className="registration-mark registration-bottom-left" />
      <span className="registration-mark registration-bottom-right" />
      <div className="story-receipt-frame">
        <div ref={paperRef} className="story-receipt-paper">
          <Receipt audit={audit} lang={lang} />
        </div>
      </div>
      <div className="story-stamp">scrollmortem</div>
    </div>
  );
});
