export type Lang = 'en' | 'ro';
export const LANG_STORAGE_KEY = 'scrollmortem.lang';

export function readLang(): Lang {
  try { return localStorage.getItem(LANG_STORAGE_KEY) === 'ro' ? 'ro' : 'en'; } catch { return 'en'; }
}
export function storeLang(lang: Lang) {
  try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch { /* ignore */ }
}

const en = {
  headlineA: 'A post-mortem', headlineB: 'for your attention.', history: 'History',
  platform: 'PLATFORM', minutesScrolled: 'MINUTES SCROLLED', estClips: 'EST. CLIPS', odometer: 'THUMB ODOMETER',
  startConfession: 'Start 15s Confession', listening: 'Listening...', finish: 'Finish Confession',
  recallPlaceholder: 'Or type what you remember, separated by commas', rule: 'MIN. 2 WORDS PER ENTRY',
  ideasRecalled: (n: number) => `${n} ${n === 1 ? 'idea' : 'ideas'} recalled`,
  avoidPlaceholder: 'What were you avoiding doing? (optional)', print: 'Print Scrollmortem', privacy: 'Stored on this device only.',
  mute: 'Mute printer sound', unmute: 'Unmute printer sound', sessionReceipt: 'Session receipt', language: 'Language',
  subtitle: 'SESSION AUTOPSY', date: 'DATE', status: 'STATUS', complete: 'AUDIT COMPLETE', timeSpent: 'TIME SPENT',
  clipsConsumed: 'EST. CLIPS CONSUMED', thumbDistance: 'THUMB DISTANCE', ideasSurvived: 'IDEAS SURVIVED', costPerIdea: 'COST PER IDEA',
  perIdea: 'min / idea', blackoutCost: '∞ min (total blackout)', whatSurvived: 'WHAT SURVIVED:', nothing: 'Nothing. Complete digital amnesia.',
  silence: 'silence', redacted: (n: number) => `[ ${n} UNRECALLED CLIPS REDACTED ]`, amnesia: 'AMNESIA RATE', tip: 'TIP (WHAT YOU WERE AVOIDING):',
  download: 'Download Receipt', preparing: 'Preparing PNG…', story: 'Story Card (9:16)', rendering: 'Rendering 9:16…',
  copy: 'Copy Image', copying: 'Copying…', copied: 'Copied', tear: 'Tear & New Audit',
  clipboardUnsupported: 'Clipboard images are not supported here. Use Download Receipt instead.', exportFailed: 'Export failed. Try again.',
  closeHistory: 'Close history', kicker: 'LOCAL SESSION HISTORY', morgue: 'Morgue', totalAudits: 'TOTAL AUDITS', avgAmnesia: 'AVG. AMNESIA',
  topAvoided: 'TOP AVOIDED TASK', pastSessions: 'Past sessions', noAudits: 'No completed audits.', reprint: 'REPRINT',
  clear: 'Clear History', confirmClear: 'Confirm Clear History', cancel: 'Cancel', none: 'None',
  voiceUnsupported: 'Voice recording isn’t supported in this browser. Your typed confession works just as well.',
  micDenied: 'Microphone access was denied. You can still type your confession below.',
  micStopped: 'The microphone couldn’t continue. Keep or edit your transcript below.',
  micFailed: 'The microphone couldn’t start. Try typing your confession instead.',
  verdicts: ['Your thumb went on a journey. Your brain stayed home.', 'A lot of scrolling. Remarkably little to show for it.', 'You kept the crumbs. The algorithm kept your afternoon.', 'Some thoughts made it out alive. A rare occurrence.', 'You actually remembered things. The algorithm is concerned.'],
  blocks: 'city blocks', laps: 'track laps', km: 'km walked by your thumb', speech: 'en-US',
};
export type Dict = typeof en;

const ro: Dict = {
  headlineA: 'O autopsie', headlineB: 'a atenției tale.', history: 'Istoric',
  platform: 'PLATFORMĂ', minutesScrolled: 'MINUTE DE SCROLL', estClips: 'CLIPURI EST.', odometer: 'ODOMETRU DEGET',
  startConfession: 'Începe confesiunea (15s)', listening: 'Ascult...', finish: 'Termină confesiunea',
  recallPlaceholder: 'Sau scrie ce îți amintești, separat prin virgulă', rule: 'MIN. 2 CUVINTE PER IDEE',
  ideasRecalled: (n) => (n === 1 ? '1 idee reținută' : `${n} idei reținute`),
  avoidPlaceholder: 'Ce evitai să faci? (opțional)', print: 'Printează Scrollmortem', privacy: 'Salvat doar pe acest dispozitiv.',
  mute: 'Oprește sunetul imprimantei', unmute: 'Pornește sunetul imprimantei', sessionReceipt: 'Bonul sesiunii', language: 'Limbă',
  subtitle: 'AUTOPSIA SESIUNII', date: 'DATA', status: 'STATUS', complete: 'AUDIT COMPLET', timeSpent: 'TIMP PETRECUT',
  clipsConsumed: 'CLIPURI ESTIMATE', thumbDistance: 'DISTANȚĂ DEGET', ideasSurvived: 'IDEI SUPRAVIEȚUITE', costPerIdea: 'COST PER IDEE',
  perIdea: 'min / idee', blackoutCost: '∞ min (amnezie totală)', whatSurvived: 'CE A SUPRAVIEȚUIT:', nothing: 'Nimic. Amnezie digitală totală.',
  silence: 'tăcere', redacted: (n) => `[ ${n} CLIPURI UITATE CENZURATE ]`, amnesia: 'RATĂ DE AMNEZIE', tip: 'BACȘIȘ (CE EVITAI SĂ FACI):',
  download: 'Descarcă Bonul', preparing: 'Se pregătește PNG…', story: 'Card Story (9:16)', rendering: 'Se randează 9:16…',
  copy: 'Copiază Imaginea', copying: 'Se copiază…', copied: 'Copiat', tear: 'Rupe și Audit Nou',
  clipboardUnsupported: 'Copierea imaginilor nu e suportată aici. Folosește Descarcă Bonul.', exportFailed: 'Exportul a eșuat. Încearcă din nou.',
  closeHistory: 'Închide istoricul', kicker: 'ISTORIC LOCAL AL SESIUNILOR', morgue: 'Morgă', totalAudits: 'TOTAL AUDITURI', avgAmnesia: 'AMNEZIE MEDIE',
  topAvoided: 'SARCINA CEA MAI EVITATĂ', pastSessions: 'Sesiuni anterioare', noAudits: 'Niciun audit finalizat.', reprint: 'REPRINTEAZĂ',
  clear: 'Șterge Istoricul', confirmClear: 'Confirmă ștergerea', cancel: 'Anulează', none: 'Nimic',
  voiceUnsupported: 'Browserul nu suportă înregistrarea vocală. Confesiunea scrisă funcționează la fel de bine.',
  micDenied: 'Accesul la microfon a fost refuzat. Poți scrie confesiunea mai jos.',
  micStopped: 'Microfonul s-a oprit. Păstrează sau editează transcrierea de mai jos.',
  micFailed: 'Microfonul nu a pornit. Încearcă să scrii confesiunea.',
  verdicts: ['Degetul a plecat în călătorie. Creierul a rămas acasă.', 'Mult scroll. Remarcabil de puțin de arătat după el.', 'Ai păstrat firimiturile. Algoritmul ți-a păstrat după-amiaza.', 'Câteva gânduri au scăpat cu viață. Un eveniment rar.', 'Chiar ți-ai amintit lucruri. Algoritmul e îngrijorat.'],
  blocks: 'blocuri', laps: 'ture de pistă', km: 'km parcurși de deget', speech: 'ro-RO',
};

export const dictionaries: Record<Lang, Dict> = { en, ro };
