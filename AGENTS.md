<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## App architecture
- Keep audit calculations in a pure shared module and test concrete session rules so receipt and telemetry stay consistent.
- Keep microphone capture and printer audio in browser-only modules; completed audits persist only in localStorage.
- Voice transcription goes through the stateless server function in src/lib/transcribe.functions.ts (Lovable AI Gateway); never store audio or transcripts server-side, to keep the privacy promise in the footer.
- Render the receipt as an independent DOM component and export that exact element with html-to-image so downloads preserve its ink and paper styling.
- Language (EN/RO) lives in src/lib/i18n.ts; receipt text is derived at render from numbers + lang so saved audits re-translate.

- Select receipt quotes deterministically from session duration in the shared audit module; keep translations in the language dictionaries so reprints and exports retain the same author.
