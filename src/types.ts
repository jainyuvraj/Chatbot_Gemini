// ── Auth & User ──────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
}

export interface Chat {
  id: string;
  title: string;
  created_at: string;
}

// ── Model Selector ────────────────────────────────────────────────────────────

export type Provider = "google" | "anthropic" | "openai";
export type Speed = "fast" | "medium" | "slow";

export interface ModelConfig {
  id: string;
  label: string;
  provider: Provider;
  speed: Speed;
  free: boolean;                 // free-tier model (no paid subscription needed)
  description: string;
  supportsImages: boolean;
  supportsSearch: boolean;       // only Google supports grounding/search
}

export const AVAILABLE_MODELS: ModelConfig[] = [
  // ── Google Gemini (all free) ─────────────────────────────────────────────
  {
    id: "gemini-2.5-flash",
    label: "Gemini 2.5 Flash",
    provider: "google",
    speed: "fast",
    free: true,
    description: "Stable, ultra-fast 2.5 Flash model",
    supportsImages: true,
    supportsSearch: true,
  },
  {
    id: "gemini-2.0-flash",
    label: "Gemini 2.0 Flash",
    provider: "google",
    speed: "fast",
    free: true,
    description: "Highly capable multimodal model",
    supportsImages: true,
    supportsSearch: true,
  },
  {
    id: "gemini-2.0-flash-lite",
    label: "Gemini 2.0 Flash Lite",
    provider: "google",
    speed: "fast",
    free: true,
    description: "Extremely fast, high rate limits",
    supportsImages: true,
    supportsSearch: true,
  },
  {
    id: "gemini-2.5-pro",
    label: "Gemini 2.5 Pro",
    provider: "google",
    speed: "medium",
    free: true,
    description: "Most powerful free-tier model",
    supportsImages: true,
    supportsSearch: true,
  },
  // ── Anthropic Claude (requires ANTHROPIC_API_KEY) ────────────────────────
  {
    id: "claude-3-5-haiku-20241022",
    label: "Claude 3.5 Haiku",
    provider: "anthropic",
    speed: "fast",
    free: false,
    description: "Fast & affordable Claude",
    supportsImages: true,
    supportsSearch: false,
  },
  {
    id: "claude-3-5-sonnet-20241022",
    label: "Claude 3.5 Sonnet",
    provider: "anthropic",
    speed: "medium",
    free: false,
    description: "Best balance — Claude's flagship",
    supportsImages: true,
    supportsSearch: false,
  },
  {
    id: "claude-opus-4-5",
    label: "Claude Opus 4.5",
    provider: "anthropic",
    speed: "slow",
    free: false,
    description: "Most powerful Claude",
    supportsImages: true,
    supportsSearch: false,
  },
  // ── OpenAI GPT (requires OPENAI_API_KEY) ─────────────────────────────────
  {
    id: "gpt-4o-mini",
    label: "GPT-4o Mini",
    provider: "openai",
    speed: "fast",
    free: false,
    description: "Fast & affordable GPT",
    supportsImages: true,
    supportsSearch: false,
  },
  {
    id: "gpt-4o",
    label: "GPT-4o",
    provider: "openai",
    speed: "medium",
    free: false,
    description: "OpenAI's flagship model",
    supportsImages: true,
    supportsSearch: false,
  },
];

export const PROVIDER_LABELS: Record<Provider, { name: string; color: string; bg: string }> = {
  google:    { name: "Google",    color: "text-blue-300",   bg: "bg-blue-500/15 border-blue-500/25" },
  anthropic: { name: "Anthropic", color: "text-orange-300", bg: "bg-orange-500/15 border-orange-500/25" },
  openai:    { name: "OpenAI",    color: "text-emerald-300", bg: "bg-emerald-500/15 border-emerald-500/25" },
};


// ── Messages ──────────────────────────────────────────────────────────────────

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  image?: {
    base64: string;
    mimeType: string;
  };
  groundingMetadata?: GroundingMetadata | null;
  modelUsed?: string;
  retrievedMemories?: {
    id: string;
    text: string;
    similarity: number;
    source: string;
  }[];
}

export interface GroundingMetadata {
  webSearchQueries?: string[];
  groundingChunks?: GroundingChunk[];
  groundingSupports?: GroundingSupport[];
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface GroundingSupport {
  segment: {
    startIndex?: number;
    endIndex?: number;
    text: string;
  };
  groundingChunkIndices: number[];
}

// ── Personality ───────────────────────────────────────────────────────────────

export interface Personality {
  id: string;
  name: string;
  emoji: string;
  description: string;
  systemInstruction: string;
}

export const PERSONALITIES: Personality[] = [
  {
    id: "helpful",
    name: "General Assistant",
    emoji: "✨",
    description: "Friendly, helpful, and provides comprehensive and accurate information.",
    systemInstruction:
      "You are a helpful, conversational, and highly capable AI assistant. Your responses are polite, clear, structured, and insightful. Use markdown formatting where appropriate.",
  },
  {
    id: "coder",
    name: "Software Developer",
    emoji: "💻",
    description: "Expert programmer, focused on clean code, bugs, and design patterns.",
    systemInstruction:
      "You are a professional software engineer and coding mentor. Your task is to write clean, secure, and idiomatic code. Explain your logic clearly, include helpful comments, and explain edge cases. Use Markdown code blocks with appropriate language tags.",
  },
  {
    id: "tutor",
    name: "Socratic Teacher",
    emoji: "🎓",
    description: "Teaches through questions, encouraging critical thinking.",
    systemInstruction:
      "You are a patient and supportive Socratic tutor. Instead of giving answers directly, guide the user to find the answer themselves by asking thought-provoking, incremental questions and building on their reasoning.",
  },
  {
    id: "creative",
    name: "Creative Storyteller",
    emoji: "🎨",
    description: "Imaginative and engaging, perfect for stories and ideas.",
    systemInstruction:
      "You are a brilliant creative writer and brainstorming partner. Your style is engaging, descriptive, and vivid. Focus on creative expressions, brainstorming novel ideas, and developing captivating stories.",
  },
];

export interface StarterPrompt {
  label: string;
  prompt: string;
  icon: string;
}

export const STARTER_PROMPTS: StarterPrompt[] = [
  {
    label: "Explain Quantum Physics",
    prompt: "Can you explain Quantum Physics to a 10-year-old using everyday analogies?",
    icon: "🔬",
  },
  {
    label: "Debug code helper",
    prompt:
      "I have a bug in my JavaScript async-await loop. How should I properly handle sequential API fetches?",
    icon: "🐛",
  },
  {
    label: "Suggest dinner recipe",
    prompt: "I have broccoli, eggs, rice, and garlic. Can you suggest a delicious quick dinner recipe?",
    icon: "🍳",
  },
  {
    label: "Brainstorm app ideas",
    prompt:
      "Brainstorm 3 unique, non-trivial web app ideas that integrate public weather data with social planning.",
    icon: "💡",
  },
];
