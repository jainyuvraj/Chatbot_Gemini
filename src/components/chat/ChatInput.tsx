import React, { useRef } from "react";
import { Search, Image, X, Send } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Personality } from "../../types";
import { ToggleSwitch } from "../ui/ToggleSwitch";
import { IconButton } from "../ui/IconButton";
import { Button } from "../ui/Button";

export interface AttachedImage {
  base64: string;
  mimeType: string;
  name: string;
}

export interface ChatInputProps {
  input: string;
  setInput: (val: string) => void;
  enableSearch: boolean;
  onToggleSearch: (val: boolean) => void;
  attachedImage: AttachedImage | null;
  setAttachedImage: (img: AttachedImage | null) => void;
  activeChatId: string | null;
  isLoading: boolean;
  currentPersonality: Personality;
  onSendMessage: () => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  input,
  setInput,
  enableSearch,
  onToggleSearch,
  attachedImage,
  setAttachedImage,
  activeChatId,
  isLoading,
  currentPersonality,
  onSendMessage,
  onFileChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canSend = (Boolean(input.trim()) || Boolean(attachedImage)) && !isLoading && Boolean(activeChatId);

  return (
    <footer className="bg-slate-950/40 backdrop-blur-xl border-t border-white/10 p-4 space-y-3 shrink-0">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-2 flex-wrap">
        {/* Search toggle */}
        <div className="flex items-center gap-2.5">
          <ToggleSwitch
            checked={enableSearch}
            onChange={onToggleSearch}
            activeColor="indigo"
            size="sm"
            icon={
              <Search
                className={`w-3.5 h-3.5 ${
                  enableSearch ? "text-indigo-400 animate-pulse" : "text-slate-500"
                }`}
              />
            }
            label={
              <span className={enableSearch ? "text-indigo-300 font-semibold" : "text-slate-400"}>
                Google Search
              </span>
            }
          />
        </div>
        <div className="text-[11px] text-slate-400 italic">
          {attachedImage ? (
            <span className="text-indigo-300 font-semibold flex items-center gap-1">
              <Image className="w-3 h-3" /> "{attachedImage.name.substring(0, 20)}" ready
            </span>
          ) : (
            <span>Drag & drop images or paste to attach</span>
          )}
        </div>
      </div>

      {/* Input box */}
      <div className="max-w-3xl mx-auto relative">
        <AnimatePresence>
          {attachedImage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white/5 border border-white/10 border-b-0 rounded-t-xl p-2.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-white/10">
                  <img
                    src={attachedImage.base64}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-200 truncate max-w-[180px]">
                    {attachedImage.name}
                  </p>
                  <p className="text-[10px] text-indigo-300 uppercase font-mono">Ready</p>
                </div>
              </div>
              <IconButton
                icon={<X className="w-3.5 h-3.5" />}
                variant="ghost"
                size="sm"
                className="bg-white/10 hover:bg-white/20 text-slate-300 rounded-full"
                onClick={() => {
                  setAttachedImage(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                title="Remove attachment"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div
          className={`flex items-end gap-2 bg-white/5 border border-white/10 rounded-xl p-1.5 focus-within:ring-2 focus-within:ring-indigo-500/50 focus-within:border-indigo-500/50 focus-within:bg-white/10 transition-all ${
            attachedImage ? "rounded-t-none" : ""
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={onFileChange}
            accept="image/*"
            className="hidden"
          />
          <IconButton
            icon={<Image className="w-4 h-4" />}
            variant="secondary"
            size="md"
            className="shrink-0"
            onClick={() => fileInputRef.current?.click()}
            title="Attach image"
          />
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSendMessage();
              }
            }}
            placeholder={
              !activeChatId
                ? "Start a new chat first..."
                : attachedImage
                ? "Describe the image or ask questions..."
                : `Message ${currentPersonality.name}...`
            }
            disabled={!activeChatId}
            rows={1}
            className="flex-1 max-h-36 min-h-[38px] bg-transparent text-white placeholder-slate-400 text-sm py-2 px-1 focus:outline-none resize-none leading-relaxed disabled:opacity-50"
          />
          <Button
            variant="primary"
            size="md"
            icon={<Send className="w-4 h-4" />}
            disabled={!canSend}
            onClick={() => onSendMessage()}
            className="shrink-0"
          />
        </div>
      </div>
    </footer>
  );
};
