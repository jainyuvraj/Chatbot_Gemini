/**
 * Speech synthesis utility for text-to-speech toggling and text cleaning.
 */
export function toggleSpeechSynthesis(
  text: string,
  id: string,
  currentlySpeakingId: string | null,
  onStateChange: (speakingId: string | null) => void
): void {
  if (!("speechSynthesis" in window)) return;

  if (currentlySpeakingId === id) {
    window.speechSynthesis.cancel();
    onStateChange(null);
    return;
  }

  window.speechSynthesis.cancel();
  const cleanText = text
    .replace(/[*_`#\-+]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/```[\s\S]*?```/g, "[Code]");

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.onend = () => onStateChange(null);
  utterance.onerror = () => onStateChange(null);

  onStateChange(id);
  window.speechSynthesis.speak(utterance);
}
