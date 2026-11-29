import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Stateless: audio lives only in this request's memory; nothing is stored or logged.
const MAX_BASE64 = 6_000_000;

export const transcribeConfession = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      audio: z.string().min(1).max(MAX_BASE64),
      mimeType: z.string().min(1).max(100),
      lang: z.enum(["en", "ro"]),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { generateChatCompletion, GatewayError } = await import("@lovable.dev/ai-gateway");
    const format = (data.mimeType.split(";")[0] ?? "audio/webm").split("/")[1] ?? "webm";
    const spoken = data.lang === "ro" ? "Romanian" : "English";
    try {
      const result = await generateChatCompletion({
        model: "google/gemini-3.8-flash",
        messages: [
          {
            role: "system",
            content:
              `You transcribe a short voice recording in which someone lists things they remember from scrolling social media. ` +
              `The speaker most likely speaks ${spoken}, but may use Romanian, English or a mix. Transcribe verbatim in the spoken language. ` +
              `Separate distinct ideas or speech pauses with ", " (comma and space). Return ONLY the comma-separated text: no quotes, markdown, labels or commentary. ` +
              `If the recording contains only silence or noise, return an empty string.`,
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Transcribe this recording." },
              { type: "input_audio", input_audio: { data: data.audio, format } },
            ],
          },
        ],
      });
      const raw = result.choices?.[0]?.message?.content;
      const text = typeof raw === "string" ? raw : "";
      return { text: cleanTranscript(text), error: null as string | null };
    } catch (error) {
      if (error instanceof GatewayError) console.error("transcription failed", error.code, error.httpStatus);
      else console.error("transcription failed");
      return { text: "", error: "failed" as string | null };
    }
  });

function cleanTranscript(text: string) {
  return text
    .replace(/```[a-z]*|```/gi, "")
    .replace(/^["'“”„]+|["'“”„]+$/g, "")
    .replace(/\s*\n+\s*/g, ", ")
    .trim()
    .replace(/[.,;\s]+$/, "");
}
