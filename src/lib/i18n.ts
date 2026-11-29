export type Lang = 'en' | 'ro';
export const LANG_STORAGE_KEY = 'scrollmortem.lang';

export function readLang(): Lang {
  try { return localStorage.getItem(LANG_STORAGE_KEY) === 'ro' ? 'ro' : 'en'; } catch { return 'en'; }
}
export function storeLang(lang: Lang) {
  try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch { /* ignore */ }
}

const en = {
  headlineA: 'A post-mortem', headlineB: 'for your attention', history: 'History',
  platform: 'PLATFORM', minutesScrolled: 'MINUTES SCROLLED', estClips: 'EST. CLIPS', odometer: 'SCROLL DISTANCE',
  startConfession: 'Start 15s Confession', listening: 'Listening...', finish: 'Finish Confession',
  recallPlaceholder: 'Or type recalled ideas separated by commas', rule: 'MIN. 2 WORDS PER ENTRY',
  ideasRecalled: (n: number) => `${n} ${n === 1 ? 'idea' : 'ideas'} recalled`,
  avoidPlaceholder: 'What task did you put off? (optional)', print: 'Print Scrollmortem', privacy: 'No account. Audio processed transiently, never stored.',
  mute: 'Mute printer sound', unmute: 'Unmute printer sound', sessionReceipt: 'Session receipt', language: 'Language',
  subtitle: 'SESSION AUTOPSY', date: 'DATE', status: 'STATUS', complete: 'AUDIT COMPLETE', timeSpent: 'TIME SPENT',
  clipsConsumed: 'EST. CLIPS CONSUMED', thumbDistance: 'SCROLL DISTANCE', ideasSurvived: 'IDEAS SURVIVED', costPerIdea: 'COST PER IDEA',
  perIdea: 'min / idea', blackoutCost: '∞ min (total blackout)', whatSurvived: 'WHAT SURVIVED:', nothing: 'Nothing. Complete digital amnesia.',
  silence: 'silence', redacted: (n: number) => `${n} UNRECALLED CLIPS · REDACTED`, amnesia: 'AMNESIA RATE', tip: 'DEFERRED TASK:',
  download: 'Download Receipt', preparing: 'Preparing PNG…', story: 'Story Card (9:16)', rendering: 'Rendering 9:16…',
  copy: 'Copy Image', copying: 'Copying…', copied: 'Copied', tear: 'Tear & New Audit',
  clipboardUnsupported: 'Clipboard images are not supported here. Use Download Receipt instead.', exportFailed: 'Export failed. Try again.',
  closeHistory: 'Close history', kicker: 'STORED LOCALLY', morgue: 'Session Archive', totalAudits: 'TOTAL AUDITS', avgAmnesia: 'AVG. AMNESIA',
  topAvoided: 'MOST DEFERRED', pastSessions: 'Past sessions', noAudits: 'No sessions saved yet.', reprint: 'REPRINT',
  clear: 'Clear History', confirmClear: 'Confirm Clear History', cancel: 'Cancel', none: 'None',
  playConfession: 'Play confession', transcribing: 'Transcribing...', transcribeFailed: 'Transcription failed. Type your ideas below or play the recording.',
  micDenied: (reason: string) => `Microphone access was blocked (${reason}). Allow microphone access. If you are using the embedded preview, open the published site in a standalone browser tab.`,
  micNotFound: (reason: string) => `No microphone was found (${reason}). Connect a microphone and try again.`,
  micBusy: (reason: string) => `The microphone is unavailable (${reason}). Close other apps using it and try again.`,
  micFailed: (reason: string) => `Microphone capture failed (${reason}). Check your browser microphone permission or open the published site in a standalone browser tab.`,
  verdicts: ['Your thumb went on a journey, while your brain stayed home.', 'A lot of scrolling, with remarkably little to show for it.', 'You kept the crumbs. The algorithm kept your afternoon.', 'Some thoughts made it out alive—a rare occurrence.', 'You actually remembered things, and the algorithm is concerned.'],
  quotes: [
    { text: 'A wealth of information creates a poverty of attention.', author: 'Herbert A. Simon' },
    { text: 'It is not that we have a short time to live, but that we waste a lot of it.', author: 'Seneca' },
    { text: 'My experience is what I agree to attend to.', author: 'William James' },
    { text: "All of humanity's problems stem from man's inability to sit quietly in a room alone.", author: 'Blaise Pascal' },
  ],
  screens: 'phone screens', speech: 'en-US',
};
export type Dict = typeof en;

const ro: Dict = {
  headlineA: 'O autopsie', headlineB: 'a atenției tale', history: 'Istoric',
  platform: 'PLATFORMĂ', minutesScrolled: 'MINUTE DE SCROLL', estClips: 'CLIPURI EST.', odometer: 'DISTANȚĂ SCROLL',
  startConfession: 'Începe confesiunea (15s)', listening: 'Ascult...', finish: 'Termină confesiunea',
  recallPlaceholder: 'Sau scrie ideile reținute separate prin virgulă', rule: 'MIN. 2 CUVINTE PER IDEE',
  ideasRecalled: (n) => (n === 1 ? '1 idee reținută' : `${n} idei reținute`),
  avoidPlaceholder: 'Ce activitate ai amânat? (opțional)', print: 'Printează Scrollmortem', privacy: 'Fără cont. Audio procesat temporar, niciodată stocat.',
  mute: 'Oprește sunetul imprimantei', unmute: 'Pornește sunetul imprimantei', sessionReceipt: 'Bonul sesiunii', language: 'Limbă',
  subtitle: 'AUTOPSIA SESIUNII', date: 'DATA', status: 'STATUS', complete: 'AUDIT COMPLET', timeSpent: 'TIMP PETRECUT',
  clipsConsumed: 'CLIPURI ESTIMATE', thumbDistance: 'DISTANȚĂ SCROLL', ideasSurvived: 'IDEI SUPRAVIEȚUITE', costPerIdea: 'COST PER IDEE',
  perIdea: 'min / idee', blackoutCost: '∞ min (amnezie totală)', whatSurvived: 'CE A SUPRAVIEȚUIT:', nothing: 'Nimic. Amnezie digitală totală.',
  silence: 'tăcere', redacted: (n) => `${n} CLIPURI UITATE · CENZURAT`, amnesia: 'RATĂ DE AMNEZIE', tip: 'ACTIVITATE AMÂNATĂ:',
  download: 'Descarcă Bonul', preparing: 'Se pregătește PNG…', story: 'Card Story (9:16)', rendering: 'Se randează 9:16…',
  copy: 'Copiază Imaginea', copying: 'Se copiază…', copied: 'Copiat', tear: 'Rupe și Audit Nou',
  clipboardUnsupported: 'Copierea imaginilor nu e suportată aici. Folosește Descarcă Bonul.', exportFailed: 'Exportul a eșuat. Încearcă din nou.',
  closeHistory: 'Închide istoricul', kicker: 'SALVAT LOCAL', morgue: 'Arhivă Sesiuni', totalAudits: 'TOTAL AUDITURI', avgAmnesia: 'AMNEZIE MEDIE',
  topAvoided: 'CEL MAI DES AMÂNAT', pastSessions: 'Sesiuni anterioare', noAudits: 'Nicio sesiune salvată încă.', reprint: 'PRINTEAZĂ DIN NOU',
  clear: 'Șterge Istoricul', confirmClear: 'Confirmă ștergerea', cancel: 'Anulează', none: 'Nimic',
  playConfession: 'Ascultă înregistrarea', transcribing: 'Se transcrie...', transcribeFailed: 'Transcrierea a eșuat. Scrie ideile mai jos sau ascultă înregistrarea.',
  micDenied: (reason) => `Accesul la microfon a fost blocat (${reason}). Permite accesul la microfon. Dacă folosești previzualizarea integrată, deschide site-ul publicat într-o filă separată de browser.`,
  micNotFound: (reason) => `Nu a fost găsit niciun microfon (${reason}). Conectează un microfon și încearcă din nou.`,
  micBusy: (reason) => `Microfonul nu este disponibil (${reason}). Închide celelalte aplicații care îl folosesc și încearcă din nou.`,
  micFailed: (reason) => `Înregistrarea de la microfon a eșuat (${reason}). Verifică permisiunea din browser sau deschide site-ul publicat într-o filă separată.`,
  verdicts: ['Degetul a plecat în călătorie, iar creierul a rămas acasă.', 'Mult scroll, cu remarcabil de puțin de arătat după el.', 'Ai păstrat firimiturile. Algoritmul ți-a păstrat după-amiaza.', 'Câteva gânduri au scăpat cu viață — un eveniment rar.', 'Chiar ți-ai amintit lucruri, iar algoritmul e îngrijorat.'],
  quotes: [
    { text: 'Abundența de informație creează o sărăcie a atenției.', author: 'Herbert A. Simon' },
    { text: 'Nu avem prea puțin timp, ci pierdem prea mult din el.', author: 'Seneca' },
    { text: 'Experiența mea este exact lucrul căruia aleg să-i acord atenție.', author: 'William James' },
    { text: 'Toate problemele omului vin din incapacitatea lui de a sta liniștit, singur, într-o cameră.', author: 'Blaise Pascal' },
  ],
  screens: 'ecrane de telefon', speech: 'ro-RO',
};

export const dictionaries: Record<Lang, Dict> = { en, ro };
