export interface FriendlyErrorResult {
  msg: string;
  icon: string;
  retryable: boolean;
}

/**
 * Converts raw API/server errors into clean, human-readable messages with appropriate icons.
 */
export function friendlyError(raw: string): FriendlyErrorResult {
  const r = (raw || "").toLowerCase();
  if (r.includes("all gemini models") || r.includes("all models")) {
    return {
      msg: "All AI models are currently busy. Please wait a moment and try again.",
      icon: "🔄",
      retryable: true,
    };
  }
  if (r.includes("high demand") || r.includes("unavailable") || r.includes("503")) {
    return {
      msg: "Gemini is experiencing high demand right now. Retrying with a backup model...",
      icon: "⏳",
      retryable: true,
    };
  }
  if (r.includes("rate limit") || r.includes("429") || r.includes("quota")) {
    return {
      msg: "You've hit the rate limit. Please wait a few seconds before sending another message.",
      icon: "🚦",
      retryable: true,
    };
  }
  if (r.includes("no longer available") || r.includes("404") || r.includes("deprecated")) {
    return {
      msg: "The AI model was updated. Switching to a backup automatically...",
      icon: "🔁",
      retryable: true,
    };
  }
  if (r.includes("api key") || r.includes("authentication") || r.includes("401")) {
    return {
      msg: "API key issue. Please check your GEMINI_API_KEY in .env.",
      icon: "🔑",
      retryable: false,
    };
  }
  if (r.includes("network") || r.includes("fetch") || r.includes("failed to fetch")) {
    return {
      msg: "Network error. Check your internet connection and try again.",
      icon: "📡",
      retryable: true,
    };
  }
  if (r.includes("image") || r.includes("8mb")) {
    return { msg: raw, icon: "🖼️", retryable: false };
  }
  return {
    msg: raw || "Something went wrong. Please try again.",
    icon: "⚠️",
    retryable: true,
  };
}
