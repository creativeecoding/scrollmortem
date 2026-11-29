# scrollmortem

> A post-mortem for your attention.

**Live App:** [scrollmortem.lovable.app](https://scrollmortem.lovable.app)

Scrollmortem is a bilingual (`EN | RO`) doomscrolling amnesia audit. Log the platform and duration of a scroll session, take a 15-second AI-transcribed voice recall test (or type your ideas manually), and print or export a thermal receipt showing how much of your attention actually survived.

## Features

- **Bilingual Interface (`EN | RO`):** Instant switching across the entire UI, voice transcription, and printed/exported thermal receipts.
- **Session Telemetry:** Log sessions up to 12 hours across TikTok, Instagram, YouTube, X, Reddit, and Threads, with live estimates for clips consumed and scroll distance measured in phone screens.
- **15s AI Voice Confession & Text Recall:** Cross-browser microphone capture (`MediaRecorder`) transcribed by a stateless server function into comma-separated ideas, with a manual comma-separated text input fallback.
- **Thermal Receipt & Procedural Audio:** Thermal ink fading proportional to your Amnesia Rate %, an unrecalled clip counter, an optional deferred-task line, attributed quotes, and mechanical thermal printer sounds synthesized with the Web Audio API.
- **Exports & Local Session Archive:** Download standalone receipt PNGs, export 9:16 Story cards, copy receipts to the clipboard, or review past audits stored locally in `localStorage` — no user accounts and no stored audio.

## Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS (TanStack Start)
- **Browser APIs:** Web Audio API (procedural printer sound synthesis), MediaRecorder API (cross-browser microphone capture), `localStorage` (client-side session archive)
- **Serverless Backend:** A stateless server function (`src/lib/transcribe.functions.ts`) calling Gemini Flash through the Lovable AI Gateway for speech-to-text. Audio and transcripts are never stored.

## Run Locally

```sh
git clone <https://github.com/creativeecoding/scrollmortem.git>
cd scrollmortem
npm install
npm run dev
```

Voice transcription needs `LOVABLE_API_KEY` set on the server. All core audit, audio, receipt, and export features run entirely client-side.

## License

Released under the [MIT License](LICENSE). You are free to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of this software, as long as the copyright notice and this permission notice are kept with any copy or substantial portion of it.
