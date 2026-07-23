import React from "react";
import Markdown from "react-markdown";
import { Globe, Brain, Copy, Check, Volume2, VolumeX } from "lucide-react";
import { motion } from "motion/react";
import { Message, User, Personality, AVAILABLE_MODELS, PROVIDER_LABELS } from "../../types";
import { Badge } from "../ui/Badge";
import { IconButton } from "../ui/IconButton";

export interface MessageItemProps {
  msg: Message;
  user: User;
  currentPersonality: Personality;
  copiedId: string | null;
  speakingId: string | null;
  onCopy: (text: string, id: string) => void;
  onToggleSpeak: (text: string, id: string) => void;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  msg,
  user,
  currentPersonality,
  copiedId,
  speakingId,
  onCopy,
  onToggleSpeak,
}) => {
  const isUser = msg.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3.5 ${isUser ? "justify-end" : "justify-start"}`}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20 shadow-sm">
          <span className="text-xs font-bold">{currentPersonality.emoji}</span>
        </div>
      )}

      <div className={`flex flex-col max-w-[85%] ${isUser ? "items-end" : "items-start"}`}>
        {/* Attached image preview */}
        {msg.image && (
          <div className="mb-2 rounded-xl overflow-hidden border border-white/10 max-w-sm shadow-xl">
            <img
              src={msg.image.base64}
              alt="Uploaded"
              className="max-h-60 object-contain w-full bg-white/5"
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        {/* Message bubble content */}
        <div
          className={`p-4 rounded-2xl shadow-lg ${
            isUser
              ? "bg-indigo-600 text-white rounded-tr-none"
              : "bg-white/5 border border-white/10 text-slate-100 rounded-tl-none backdrop-blur-xl"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
          ) : (
            <div className="markdown-body prose max-w-none text-sm space-y-2 leading-relaxed">
              <Markdown
                components={{
                  h1: ({ children }) => (
                    <h1 className="text-lg font-bold text-white mt-4 mb-2">{children}</h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="text-base font-bold text-white mt-3 mb-1.5">{children}</h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-sm font-bold text-white mt-2.5 mb-1">{children}</h3>
                  ),
                  p: ({ children }) => (
                    <p className="mb-2.5 last:mb-0 text-slate-200">{children}</p>
                  ),
                  ul: ({ children }) => (
                    <ul className="list-disc pl-5 mb-3.5 space-y-1 text-slate-200">{children}</ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="list-decimal pl-5 mb-3.5 space-y-1 text-slate-200">
                      {children}
                    </ol>
                  ),
                  li: ({ children }) => <li className="text-sm text-slate-300">{children}</li>,
                  code: ({ children }) => (
                    <code className="bg-white/10 text-indigo-200 border border-white/5 px-1 py-0.5 rounded text-xs font-mono">
                      {children}
                    </code>
                  ),
                  pre: ({ children }) => (
                    <pre className="bg-slate-950/60 text-slate-100 p-3.5 rounded-xl overflow-x-auto my-3 text-xs font-mono border border-white/10">
                      {children}
                    </pre>
                  ),
                  table: ({ children }) => (
                    <div className="overflow-x-auto my-4">
                      <table className="min-w-full divide-y divide-white/10 border border-white/10 rounded-lg text-xs">
                        {children}
                      </table>
                    </div>
                  ),
                  th: ({ children }) => (
                    <th className="bg-white/5 px-3 py-2 text-left font-semibold text-slate-200 border-b border-white/10">
                      {children}
                    </th>
                  ),
                  td: ({ children }) => (
                    <td className="px-3 py-1.5 border-b border-white/5 text-slate-300">
                      {children}
                    </td>
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-indigo-500 pl-4 italic text-slate-400 my-2">
                      {children}
                    </blockquote>
                  ),
                }}
              >
                {msg.content}
              </Markdown>
            </div>
          )}
        </div>

        {/* Citations */}
        {!isUser &&
          msg.groundingMetadata?.groundingChunks &&
          msg.groundingMetadata.groundingChunks.length > 0 && (
            <div className="mt-2.5 w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-300 text-[11px] uppercase tracking-wider">
                <Globe className="w-3.5 h-3.5 text-indigo-400" />
                <span>Search Grounding Citations</span>
              </div>
              <ul className="space-y-1">
                {msg.groundingMetadata.groundingChunks.map((chunk, cidx) =>
                  chunk.web ? (
                    <li key={cidx}>
                      <a
                        href={chunk.web.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-300 hover:underline text-xs truncate block"
                      >
                        [{cidx + 1}] {chunk.web.title || chunk.web.uri}
                      </a>
                    </li>
                  ) : null
                )}
              </ul>
            </div>
          )}

        {/* Retrieved Memories */}
        {!isUser && msg.retrievedMemories && msg.retrievedMemories.length > 0 && (
          <div className="mt-2.5 w-full bg-violet-500/5 border border-violet-500/15 rounded-xl p-3 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-violet-300 text-[11px] uppercase tracking-wider">
              <Brain className="w-3.5 h-3.5" />
              <span>Recalled Semantic Memories</span>
            </div>
            <ul className="space-y-1.5">
              {msg.retrievedMemories.map((mem) => (
                <li
                  key={mem.id}
                  className="text-slate-300 bg-white/5 p-2 rounded-lg flex flex-col gap-1"
                >
                  <p className="leading-relaxed">"{mem.text}"</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span className="capitalize">Source: {mem.source}</span>
                    <Badge variant="violet">
                      {(mem.similarity * 100).toFixed(0)}% match
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Bubble footer actions & timestamp */}
        <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400 px-1">
          <span>{msg.timestamp}</span>
          {!isUser && (
            <>
              {msg.modelUsed && (() => {
                const config = AVAILABLE_MODELS.find((m) => m.id === msg.modelUsed);
                if (!config) return null;
                return (
                  <>
                    <span className="text-slate-600">|</span>
                    <Badge variant={config.provider as any}>{config.label}</Badge>
                  </>
                );
              })()}
              <span className="text-slate-600">|</span>
              <button
                onClick={() => onCopy(msg.content, msg.id)}
                className="hover:text-slate-200 flex items-center gap-1 transition cursor-pointer"
              >
                {copiedId === msg.id ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <span className="text-slate-600">|</span>
              <button
                onClick={() => onToggleSpeak(msg.content, msg.id)}
                className={`flex items-center gap-1 transition cursor-pointer ${
                  speakingId === msg.id ? "text-indigo-400" : "hover:text-slate-200"
                }`}
              >
                {speakingId === msg.id ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 animate-pulse" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Speak</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-indigo-500 shadow-lg">
          {user.picture ? (
            <img
              src={user.picture}
              alt={user.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">
              {user.name?.charAt(0)}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};
