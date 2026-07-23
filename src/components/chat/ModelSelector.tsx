import React, { useRef, useEffect } from "react";
import { ChevronDown, Lock } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ModelConfig, AVAILABLE_MODELS, PROVIDER_LABELS, Provider } from "../../types";
import { Badge } from "../ui/Badge";

export interface ModelSelectorProps {
  selectedModel: ModelConfig;
  onSelectModel: (model: ModelConfig) => void;
  providerStatus: Record<string, boolean>;
  showDropdown: boolean;
  onToggleDropdown: () => void;
  onCloseDropdown: () => void;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  selectedModel,
  onSelectModel,
  providerStatus,
  showDropdown,
  onToggleDropdown,
  onCloseDropdown,
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close model dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onCloseDropdown();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onCloseDropdown]);

  const activeProvider = PROVIDER_LABELS[selectedModel.provider];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={onToggleDropdown}
        className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border transition cursor-pointer ${activeProvider.bg} ${activeProvider.color}`}
      >
        <span>{selectedModel.label}</span>
        <span className="text-[9px] uppercase tracking-wide opacity-70 px-1.5 py-0.5 rounded bg-white/10">
          {selectedModel.speed}
        </span>
        <ChevronDown
          className={`w-3 h-3 transition-transform ${showDropdown ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 mt-2 w-72 bg-slate-900 border border-white/10 rounded-xl shadow-2xl shadow-black/50 z-50 overflow-hidden"
          >
            <div className="px-3 pt-2.5 pb-1">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                Select Model
              </p>
            </div>

            {(["google", "anthropic", "openai"] as Provider[]).map((provider) => {
              const models = AVAILABLE_MODELS.filter((m) => m.provider === provider);
              const pInfo = PROVIDER_LABELS[provider];
              const hasKey = providerStatus[provider];
              return (
                <div key={provider} className="px-2 pb-2">
                  {/* Provider header */}
                  <div className="flex items-center justify-between px-2 py-1.5">
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${pInfo.color}`}>
                      {pInfo.name}
                    </span>
                    {!hasKey && (
                      <span className="text-[9px] text-slate-500 italic">Add API key to .env</span>
                    )}
                  </div>

                  {/* Models */}
                  {models.map((model) => {
                    const isActive = selectedModel.id === model.id;
                    const isDisabled = !hasKey;
                    return (
                      <button
                        key={model.id}
                        disabled={isDisabled}
                        onClick={() => {
                          onSelectModel(model);
                          onCloseDropdown();
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition mb-0.5 cursor-pointer ${
                          isActive
                            ? `${pInfo.bg} ${pInfo.color} border`
                            : isDisabled
                            ? "opacity-35 cursor-not-allowed text-slate-500"
                            : "hover:bg-white/5 text-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isDisabled && <Lock className="w-3 h-3 shrink-0 text-slate-600" />}
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{model.label}</p>
                            <p className="text-[10px] text-slate-500 truncate">{model.description}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          {model.supportsSearch && (
                            <Badge variant="indigo">Search</Badge>
                          )}
                          <Badge
                            variant={
                              model.speed === "fast"
                                ? "fast"
                                : model.speed === "medium"
                                ? "medium"
                                : "slow"
                            }
                          >
                            {model.speed}
                          </Badge>
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}

            <div className="px-3 py-2 border-t border-white/5 text-[10px] text-slate-500">
              Add <code className="bg-white/5 px-1 rounded">ANTHROPIC_API_KEY</code> or{" "}
              <code className="bg-white/5 px-1 rounded">OPENAI_API_KEY</code> to .env to unlock
              more models.
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
