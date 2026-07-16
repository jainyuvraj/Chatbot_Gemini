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
