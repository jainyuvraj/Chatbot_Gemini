import { Message, Personality } from "../types";

/**
 * Downloads current chat conversation as a clean Markdown file.
 */
export function exportChatToMarkdown(messages: Message[], personality: Personality): void {
  if (messages.length === 0) return;

  let md = `# Chat Export (${personality.name})\nExported: ${new Date().toLocaleString()}\n\n---\n\n`;

  messages.forEach((msg) => {
    md += `### **${msg.role === "user" ? "You" : "Gemini"}** *(${msg.timestamp})*\n\n${msg.content}\n\n---\n\n`;
  });

  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `chat-${Date.now()}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Copies text to the system clipboard.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
