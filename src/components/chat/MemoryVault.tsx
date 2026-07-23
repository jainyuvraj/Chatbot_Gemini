import React from "react";
import { Brain, RefreshCw, X, Zap, Plus, Trash2, Database, Info } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { Badge } from "../ui/Badge";

export interface MemoryItem {
  id: string;
  text: string;
  source: string;
  created_at: string;
}

export interface MemoryVaultProps {
  showMemoryVault: boolean;
  onClose: () => void;
  globalMemory: boolean;
  allMemories: MemoryItem[];
  isMemoriesLoading: boolean;
  manualMemoryText: string;
  setManualMemoryText: (val: string) => void;
  isAddingMemory: boolean;
  onFetchMemories: () => void;
  onAddManualMemory: (e: React.FormEvent) => void;
  onDeleteMemory: (id: string) => void;
  onClearAllMemories: () => void;
}

export const MemoryVault: React.FC<MemoryVaultProps> = ({
  showMemoryVault,
  onClose,
  globalMemory,
  allMemories,
  isMemoriesLoading,
  manualMemoryText,
  setManualMemoryText,
  isAddingMemory,
  onFetchMemories,
  onAddManualMemory,
  onDeleteMemory,
  onClearAllMemories,
}) => {
  return (
    <AnimatePresence>
      {showMemoryVault && (
        <motion.aside
          initial={{ opacity: 0, x: 300 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 300 }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className="w-full sm:w-[380px] bg-slate-950/95 backdrop-blur-3xl border-l border-white/10 flex flex-col z-30 shrink-0 overflow-hidden"
        >
          {/* Header */}
          <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-violet-400" />
              <div>
                <h3 className="font-semibold text-sm text-white">Memory Vault</h3>
                <p className="text-[11px] text-slate-400">Your global semantic memories</p>
              </div>
            </div>
            <div className="flex gap-1.5">
              <IconButton
                icon={<RefreshCw className="w-4 h-4" />}
                variant="ghost"
                size="sm"
                onClick={onFetchMemories}
                title="Refresh memories"
              />
              <IconButton
                icon={<X className="w-4 h-4" />}
                variant="ghost"
                size="sm"
                onClick={onClose}
                title="Close vault"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5" style={{ scrollbarWidth: "thin" }}>
            {/* Memory toggle status banner */}
            <div
              className={`rounded-xl p-3 text-xs border ${
                globalMemory
                  ? "bg-violet-500/10 border-violet-500/25 text-violet-300"
                  : "bg-white/5 border-white/10 text-slate-400"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold mb-1">
                <Zap className="w-3.5 h-3.5" />
                Memory is currently{" "}
                <span className={globalMemory ? "text-violet-200" : "text-slate-300"}>
                  {globalMemory ? "ACTIVE" : "OFF"}
                </span>
              </div>
              <p>
                {globalMemory
                  ? "Memories from all your chats are recalled when relevant."
                  : "Toggle Memory ON in the header to enable cross-chat recall."}
              </p>
            </div>

            {/* Add memory form */}
            <form onSubmit={onAddManualMemory} className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Inject Custom Memory
              </label>
              <div className="flex gap-2">
                <input
                  value={manualMemoryText}
                  onChange={(e) => setManualMemoryText(e.target.value)}
                  placeholder="e.g. I prefer Python over JavaScript"
                  className="flex-1 bg-white/5 border border-white/10 focus:border-violet-500 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none transition placeholder-slate-500"
                />
                <Button
                  type="submit"
                  variant="violet"
                  size="xs"
                  loading={isAddingMemory}
                  disabled={isAddingMemory || manualMemoryText.trim().length < 5}
                  icon={<Plus className="w-4 h-4" />}
                />
              </div>
            </form>

            <hr className="border-white/10" />

            {/* Saved memories list */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Saved Memories ({allMemories.length})
                </label>
                {allMemories.length > 0 && (
                  <button
                    onClick={onClearAllMemories}
                    className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Clear All
                  </button>
                )}
              </div>

              {isMemoriesLoading ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-2 text-violet-400" />
                  Loading...
                </div>
              ) : allMemories.length === 0 ? (
                <div className="bg-white/5 border border-dashed border-white/10 rounded-xl p-6 text-center text-slate-400 space-y-1">
                  <Database className="w-8 h-8 mx-auto text-slate-600 mb-1" />
                  <p className="text-xs font-semibold text-slate-300">No memories yet</p>
                  <p className="text-[11px]">
                    Chat with Memory ON to start building your semantic index.
                  </p>
                </div>
              ) : (
                <div
                  className="space-y-2 max-h-[400px] overflow-y-auto pr-1"
                  style={{ scrollbarWidth: "thin" }}
                >
                  {allMemories.map((mem) => (
                    <div
                      key={mem.id}
                      className="bg-white/5 border border-white/5 hover:border-white/10 rounded-xl p-3 space-y-2 relative group transition"
                    >
                      <IconButton
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        variant="ghost"
                        size="xs"
                        onClick={() => onDeleteMemory(mem.id)}
                        className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 hover:text-red-400"
                        title="Delete memory"
                      />
                      <p className="text-xs text-slate-200 leading-relaxed pr-6">"{mem.text}"</p>
                      <div className="flex items-center justify-between text-[9px] text-slate-400 font-mono pt-1 border-t border-white/5">
                        <span className="capitalize">Source: {mem.source}</span>
                        <span>{new Date(mem.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Explanatory footer */}
            <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-3.5 text-[11px] text-slate-400 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-indigo-300">
                <Info className="w-3.5 h-3.5" />
                <span>How it works</span>
              </div>
              <p>
                When Memory is ON, each message is embedded using{" "}
                <code className="bg-indigo-500/10 text-indigo-200 px-1 rounded font-mono">
                  gemini-embedding-2-preview
                </code>{" "}
                and stored in Supabase pgvector. On your next message, we cosine-search your entire
                memory index and inject the top matches into Gemini's context.
              </p>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
