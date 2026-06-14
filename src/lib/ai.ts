/**
 * AI reply generation using an OpenAI-compatible chat completions endpoint.
 * Optimised for Indonesian-language, contextual social replies.
 */

const OPENAI_BASE =
  process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";

export interface AIReplyContext {
  /** The incoming comment/DM text we are replying to */
  incoming: string;
  /** Business / brand description for grounding */
  businessContext?: string;
  /** Knowledge base snippets (FAQ, product info) */
  knowledge?: string;
  /** Brand tone: formal | semi-formal | santai | custom */
  tone?: string;
  /** Bot persona / name */
  persona?: string;
  /** Language preference: id | en | auto */
  language?: string;
  /** Prior turns in the conversation for multi-turn context */
  history?: { role: "user" | "assistant"; content: string }[];
}

const TONE_HINTS: Record<string, string> = {
  formal: "Gunakan bahasa formal, sopan, dan profesional.",
  "semi-formal": "Gunakan bahasa semi-formal yang ramah namun tetap profesional.",
  santai: "Gunakan bahasa santai dan akrab khas percakapan Indonesia (boleh pakai 'kak', 'min').",
};

export async function generateAIReply(ctx: AIReplyContext): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const langInstruction =
    ctx.language === "en"
      ? "Reply in English."
      : ctx.language === "id"
        ? "Balas dalam Bahasa Indonesia."
        : "Detect the language of the incoming message and reply in the same language (Indonesian or English).";

  const toneInstruction = ctx.tone
    ? TONE_HINTS[ctx.tone] ?? `Tone: ${ctx.tone}.`
    : TONE_HINTS["semi-formal"];

  const systemPrompt = [
    `Kamu adalah asisten layanan pelanggan AI${
      ctx.persona ? ` bernama "${ctx.persona}"` : ""
    } untuk sebuah bisnis di Indonesia.`,
    "Tugasmu membalas komentar atau pesan pelanggan secara natural, relevan, dan membantu.",
    toneInstruction,
    langInstruction,
    "Jawaban harus singkat (maksimal 2-3 kalimat), tidak bertele-tele, dan langsung menjawab maksud pelanggan.",
    ctx.businessContext ? `Konteks bisnis: ${ctx.businessContext}` : "",
    ctx.knowledge ? `Basis pengetahuan:\n${ctx.knowledge}` : "",
    "Jika kamu tidak yakin atau pertanyaan butuh manusia, sarankan untuk menghubungi tim secara langsung.",
  ]
    .filter(Boolean)
    .join("\n");

  const messages = [
    { role: "system", content: systemPrompt },
    ...(ctx.history ?? []),
    { role: "user", content: ctx.incoming },
  ];

  // If no API key is configured, return a graceful fallback so the UI still works.
  if (!apiKey || apiKey === "sk-xxx") {
    return fallbackReply(ctx);
  }

  try {
    const res = await fetch(`${OPENAI_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.7,
        max_tokens: 300,
      }),
    });

    if (!res.ok) {
      return fallbackReply(ctx);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return (
      data.choices?.[0]?.message?.content?.trim() || fallbackReply(ctx)
    );
  } catch {
    return fallbackReply(ctx);
  }
}

function fallbackReply(ctx: AIReplyContext): string {
  return `Halo! Terima kasih sudah menghubungi kami. ${
    ctx.persona ? `Saya ${ctx.persona}. ` : ""
  }Tim kami akan segera membantu Anda terkait "${ctx.incoming.slice(
    0,
    60,
  )}". Mohon tunggu sebentar ya 🙏`;
}

/**
 * Lightweight intent / lead-scoring heuristic used by contact auto-save.
 * Returns a score 1-100 and extracted tags.
 */
export function analyzeIntent(text: string): {
  score: number;
  tags: string[];
} {
  const lower = text.toLowerCase();
  const tags: string[] = [];
  let score = 30;

  const buying = ["harga", "beli", "order", "pesan", "cod", "stok", "ready", "berapa"];
  const interest = ["info", "detail", "tanya", "mau", "minat"];
  const complaint = ["komplain", "rusak", "kecewa", "lambat", "refund"];

  if (buying.some((k) => lower.includes(k))) {
    score += 45;
    tags.push("prospek-harga");
  }
  if (interest.some((k) => lower.includes(k))) {
    score += 20;
    tags.push("prospek");
  }
  if (complaint.some((k) => lower.includes(k))) {
    tags.push("komplain");
    score += 10;
  }

  return { score: Math.min(100, score), tags };
}

/** Extract an email address from text if present. */
export function extractEmail(text: string): string | null {
  const m = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  return m ? m[0] : null;
}
