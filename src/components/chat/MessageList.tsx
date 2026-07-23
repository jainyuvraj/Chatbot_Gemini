import React from "react";
import { Sparkles, Brain, Plus, ArrowDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Message, User, Personality, STARTER_PROMPTS } from "../../types";
import { MessageItem } from "./MessageItem";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";

export interface MessageListProps {
  activeChatId: string | null;
  messages: Message[];
  user: User;
  currentPersonality: Personality;
  globalMemory: boolean;
  isLoading: boolean;
  copiedId: string | null;
  speakingId: string | null;
  showScrollDown: boolean;
  onSendMessage: (text?: string) => void;
  onNewChat: () => void;
  onCopy: (text: string, id: string) => void;
  onToggleSpeak: (text: string, id: string) => void;
  onScrollBottom: () => void;
  chatContainerRef: React.RefObject<HTMLDivElement | null>;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  onScroll: () => void;
}

export const MessageList: React.FC<MessageListProps> = ({
  activeChatId,
  messages,
  user,
  currentPersonality,
  globalMemory,
  isLoading,
  copiedId,
  speakingId,
  showScrollDown,
  onSendMessage,
  onNewChat,
  onCopy,
  onToggleSpeak,
  onScrollBottom,
  chatContainerRef,
  messagesEndRef,
  onScroll,
}) => {
  return (
    <div className="flex-1 flex flex-col overflow-hidden relative border-r border-white/5">
      {/* Scrollable messages container */}
      <div
        ref={chatContainerRef}
        onScroll={onScroll}
        className="flex-1 overflow-y-auto px-4 py-6 space-y-6"
        style={{ scrollbarWidth: "thin" }}
      >
        {!activeChatId || messages.length === 0 ? (
          /* Welcome Screen / Empty State */
          <div className="max-w-2xl mx-auto text-center py-8 space-y-8">
            <div className="space-y-3">
              <div className="inline-flex items-center justify-center bg-indigo-500/10 text-indigo-400 w-16 h-16 rounded-2xl mb-2 border border-indigo-500/20 shadow-lg">
                <Sparkles className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-white">
                {activeChatId ? "Start the conversation!" : `Welcome back, ${user.name.split(" ")[0]}!`}
              </h2>
              <p className="text-slate-300 text-sm max-w-md mx-auto">
                {activeChatId
                  ? "This is a fresh chat. Ask anything — your context is isolated from other chats."
                  : "Select a chat from the sidebar or start a new one."}
              </p>

              {/* Memory status hint */}
              <div
                className={`inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border ${
                  globalMemory
                    ? "bg-violet-500/10 border-violet-500/30 text-violet-300"
                    : "bg-white/5 border-white/10 text-slate-400"
                }`}
              >
                <Brain className="w-3.5 h-3.5" />
                {globalMemory
                  ? "Global memory ON — recalling context from all your past chats"
                  : "Memory OFF — only this chat's context is used"}
              </div>
            </div>

            {activeChatId && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
                {STARTER_PROMPTS.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => onSendMessage(s.prompt)}
                    className="flex items-start text-left gap-3 bg-white/5 border border-white/10 hover:border-indigo-500/50 hover:bg-white/10 text-slate-200 p-3 rounded-xl hover:-translate-y-0.5 transition cursor-pointer"
                  >
                    <span className="text-lg bg-white/10 p-1.5 rounded-lg shrink-0">{s.icon}</span>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-200">{s.label}</h4>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{s.prompt}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {!activeChatId && (
              <Button
                variant="primary"
                size="lg"
                icon={<Plus className="w-4 h-4" />}
                onClick={onNewChat}
              >
                Start New Chat
              </Button>
            )}
          </div>
        ) : (
          /* Messages list */
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => (
              <MessageItem
                key={msg.id}
                msg={msg}
                user={user}
                currentPersonality={currentPersonality}
                copiedId={copiedId}
                speakingId={speakingId}
                onCopy={onCopy}
                onToggleSpeak={onToggleSpeak}
              />
            ))}
          </div>
        )}

        {/* Typing indicator */}
        {isLoading && (
          <div className="max-w-3xl mx-auto flex gap-3.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
              <span className="text-xs">{currentPersonality.emoji}</span>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none flex items-center gap-2 backdrop-blur-xl">
              <span className="text-xs text-slate-400">Gemini is thinking...</span>
              <div className="flex gap-1">
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Scroll down button */}
      <AnimatePresence>
        {showScrollDown && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute bottom-6 right-6 z-10"
          >
            <IconButton
              icon={<ArrowDown className="w-4 h-4" />}
              variant="secondary"
              size="lg"
              onClick={onScrollBottom}
              title="Scroll to bottom"
              className="bg-white/10 backdrop-blur-lg hover:bg-white/25 text-white border border-white/10 p-2.5 rounded-full shadow-lg"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
