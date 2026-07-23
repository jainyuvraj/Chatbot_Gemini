import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

// ─── Provider detection ───────────────────────────────────────────────────────

export type Provider = "google" | "anthropic" | "openai";

export function getProvider(modelId: string): Provider {
  if (modelId.startsWith("gemini")) return "google";
  if (modelId.startsWith("claude")) return "anthropic";
  if (modelId.startsWith("gpt") || modelId.startsWith("o1") || modelId.startsWith("o3")) return "openai";
  return "google";
}

// ─── Lazy client initialization ───────────────────────────────────────────────
// Clients are only created if their API key is present, so missing keys
// just means those models are unavailable — not a crash.

let googleAI: GoogleGenAI | null = null;
let anthropicClient: Anthropic | null = null;
let openaiClient: OpenAI | null = null;

export function getGoogleAI(): GoogleGenAI {
  if (!googleAI) {
    googleAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY!,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return googleAI;
}

export function getAnthropicClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return anthropicClient;
}

export function getOpenAIClient(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) return null;
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
}

// ─── Retryable error detection ────────────────────────────────────────────────

export function isRetryableError(err: any): boolean {
  const status = err?.status ?? err?.response?.status ?? err?.statusCode;
  const msg = (err?.message || "").toLowerCase();
  return (
    status === 503 || status === 429 || status === 404 ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("no longer available") ||
    msg.includes("overloaded") ||
    msg.includes("rate limit")
  );
}

// ─── Message format ───────────────────────────────────────────────────────────

export interface NormalizedMessage {
  role: "user" | "assistant";
  content: string;
}

export interface GenerateOptions {
  model: string;
  messages: NormalizedMessage[];         // previous conversation history
  userMessage: string;                   // current user message
  systemInstruction?: string;
  enableSearch?: boolean;
  attachedImage?: { base64: string; mimeType: string } | null;
}

export interface GenerateResult {
  text: string;
  modelUsed: string;
  groundingMetadata?: any;
}

// ─── Google Gemini ────────────────────────────────────────────────────────────

async function generateGoogle(opts: GenerateOptions): Promise<GenerateResult> {
  const ai = getGoogleAI();

  // Format history for Gemini (role: "user" | "model")
  const formattedHistory = opts.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  // Build current message parts (text + optional image)
  const currentParts: any[] = [];
  if (opts.attachedImage?.base64 && opts.attachedImage?.mimeType) {
    const base64Data = opts.attachedImage.base64.replace(/^data:image\/[a-z]+;base64,/, "");
    currentParts.push({ inlineData: { mimeType: opts.attachedImage.mimeType, data: base64Data } });
  }
  currentParts.push({ text: opts.userMessage || "Analyze this image." });

  const contents = [
    ...formattedHistory,
    { role: "user", parts: currentParts },
  ];

  const tools = opts.enableSearch ? [{ googleSearch: {} }] : [];
  const response = await ai.models.generateContent({
    model: opts.model,
    contents,
    config: { systemInstruction: opts.systemInstruction, tools },
  });

  return {
    text: response.text || "",
    modelUsed: opts.model,
    groundingMetadata: response.candidates?.[0]?.groundingMetadata || null,
  };
}

// ─── Anthropic Claude ─────────────────────────────────────────────────────────

async function generateAnthropic(opts: GenerateOptions): Promise<GenerateResult> {
  const client = getAnthropicClient();
  if (!client) throw new Error("ANTHROPIC_API_KEY is not configured. Add it to your .env file.");

  // Build messages (Anthropic uses "user"/"assistant")
  const messages: Anthropic.MessageParam[] = [];

  for (const m of opts.messages) {
    messages.push({ role: m.role, content: m.content });
  }

  // Add current user message (with optional image)
  const userContent: Anthropic.MessageParam["content"] = [];
  if (opts.attachedImage?.base64 && opts.attachedImage?.mimeType) {
    const base64Data = opts.attachedImage.base64.replace(/^data:image\/[a-z]+;base64,/, "");
    userContent.push({
      type: "image",
      source: { type: "base64", media_type: opts.attachedImage.mimeType as any, data: base64Data },
    });
  }
  userContent.push({ type: "text", text: opts.userMessage || "Analyze this image." });
  messages.push({ role: "user", content: userContent });

  const response = await client.messages.create({
    model: opts.model,
    max_tokens: 8096,
    system: opts.systemInstruction,
    messages,
  });

  const text = response.content
    .filter((c) => c.type === "text")
    .map((c: any) => c.text)
    .join("");

  return { text, modelUsed: opts.model };
}

// ─── OpenAI GPT ───────────────────────────────────────────────────────────────

async function generateOpenAI(opts: GenerateOptions): Promise<GenerateResult> {
  const client = getOpenAIClient();
  if (!client) throw new Error("OPENAI_API_KEY is not configured. Add it to your .env file.");

  const messages: OpenAI.ChatCompletionMessageParam[] = [];

  // System instruction
  if (opts.systemInstruction) {
    messages.push({ role: "system", content: opts.systemInstruction });
  }

  // History
  for (const m of opts.messages) {
    messages.push({ role: m.role, content: m.content });
  }

  // Current user message (with optional image)
  const userContent: OpenAI.ChatCompletionContentPart[] = [];
  if (opts.attachedImage?.base64 && opts.attachedImage?.mimeType) {
    userContent.push({ type: "image_url", image_url: { url: opts.attachedImage.base64 } });
  }
  userContent.push({ type: "text", text: opts.userMessage || "Analyze this image." });
  messages.push({ role: "user", content: userContent });

  const response = await client.chat.completions.create({
    model: opts.model,
    messages,
    max_tokens: 4096,
  });

  const text = response.choices[0]?.message?.content || "";
  return { text, modelUsed: opts.model };
}

// ─── Fallback chain per provider ─────────────────────────────────────────────

// When the chosen model fails with a retryable error, try the next model
// from the same provider's fallback list before giving up.
const GOOGLE_FALLBACKS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-2.5-pro"];
const ANTHROPIC_FALLBACKS = ["claude-3-5-haiku-20241022"];
const OPENAI_FALLBACKS = ["gpt-4o-mini"];

// ─── Main entry point ─────────────────────────────────────────────────────────

export async function generateResponse(opts: GenerateOptions): Promise<GenerateResult> {
  const provider = getProvider(opts.model);

  // Build fallback chain: chosen model first, then provider's fallbacks
  const fallbackChain = (() => {
    switch (provider) {
      case "google":    return [opts.model, ...GOOGLE_FALLBACKS.filter(m => m !== opts.model)];
      case "anthropic": return [opts.model, ...ANTHROPIC_FALLBACKS.filter(m => m !== opts.model)];
      case "openai":    return [opts.model, ...OPENAI_FALLBACKS.filter(m => m !== opts.model)];
    }
  })();

  let lastError: any;

  for (const model of fallbackChain) {
    try {
      console.log(`🤖 [${provider}] Trying: ${model}`);
      const currentOpts = { ...opts, model };

      let result: GenerateResult;
      switch (provider) {
        case "google":    result = await generateGoogle(currentOpts); break;
        case "anthropic": result = await generateAnthropic(currentOpts); break;
        case "openai":    result = await generateOpenAI(currentOpts); break;
      }

      console.log(`✅ Response from: ${model}`);
      return result!;
    } catch (err: any) {
      if (isRetryableError(err)) {
        console.warn(`⚠️  ${model} unavailable (${err?.status ?? "error"}), trying next...`);
        lastError = err;
        continue;
      }
      throw err; // non-retryable (auth, bad key, etc.) — bubble up immediately
    }
  }

  throw Object.assign(
    new Error(`All ${provider} models are currently busy. Please try again in a moment.`),
    { status: 503, allModelsFailed: true, originalError: lastError }
  );
}

// ─── API key status (sent to frontend to enable/disable model options) ────────

export function getProviderStatus() {
  return {
    google: !!process.env.GEMINI_API_KEY,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    openai: !!process.env.OPENAI_API_KEY,
  };
}
