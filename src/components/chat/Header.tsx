import React from "react";
import { ChevronLeft, Brain, Database, Download, Trash2 } from "lucide-react";
import { ModelConfig, Chat } from "../../types";
import { ModelSelector } from "./ModelSelector";
import { ToggleSwitch } from "../ui/ToggleSwitch";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";

export interface HeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  activeChatId: string | null;
  chats: Chat[];
  selectedModel: ModelConfig;
  onSelectModel: (m: ModelConfig) => void;
  providerStatus: Record<string, boolean>;
  showModelDropdown: boolean;
  onToggleModelDropdown: () => void;
  onCloseModelDropdown: () => void;
  globalMemory: boolean;
  onToggleGlobalMemory: (val: boolean) => void;
  showMemoryVault: boolean;
  onToggleMemoryVault: () => void;
  onExportChat: () => void;
  onClearChat: () => void;
  hasMessages: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  sidebarOpen,
  onToggleSidebar,
  activeChatId,
  chats,
  selectedModel,
  onSelectModel,
  providerStatus,
  showModelDropdown,
  onToggleModelDropdown,
  onCloseModelDropdown,
  globalMemory,
  onToggleGlobalMemory,
  showMemoryVault,
  onToggleMemoryVault,
  onExportChat,
  onClearChat,
  hasMessages,
}) => {
  const activeChat = chats.find((c) => c.id === activeChatId);
  const titleText = activeChatId ? activeChat?.title || "Chat" : "Gemini Chatbot";

  return (
    <header className="bg-slate-950/20 backdrop-blur-md border-b border-white/10 px-4 py-3 flex items-center justify-between gap-3 shrink-0 z-10">
      <div className="flex items-center gap-3">
        {/* Sidebar toggle */}
        <IconButton
          icon={
            <ChevronLeft
              className={`w-4 h-4 transition-transform ${sidebarOpen ? "" : "rotate-180"}`}
            />
          }
          variant="ghost"
          size="md"
          onClick={onToggleSidebar}
          title="Toggle sidebar"
        />

        <div>
          <h1 className="font-semibold text-base text-white flex items-center gap-2 flex-wrap">
            <span>{titleText}</span>

            {/* Model selector dropdown */}
            <ModelSelector
              selectedModel={selectedModel}
              onSelectModel={onSelectModel}
              providerStatus={providerStatus}
              showDropdown={showModelDropdown}
              onToggleDropdown={onToggleModelDropdown}
              onCloseDropdown={onCloseModelDropdown}
            />
          </h1>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center flex-wrap gap-2">
        {/* Memory Toggle */}
        <ToggleSwitch
          id="memory-toggle-btn"
          checked={globalMemory}
          onChange={onToggleGlobalMemory}
          activeColor="violet"
          icon={<Brain className={`w-3.5 h-3.5 ${globalMemory ? "animate-pulse" : ""}`} />}
          label={`Memory ${globalMemory ? "ON" : "OFF"}`}
          title={
            globalMemory
              ? "Global memory ON — recalling memories across all chats"
              : "Memory OFF — using current chat only"
          }
        />

        {/* Memory Vault button */}
        <Button
          variant={showMemoryVault ? "primary" : "subtle"}
          size="sm"
          icon={<Database className="w-3.5 h-3.5" />}
          onClick={onToggleMemoryVault}
          customBg={showMemoryVault ? "bg-indigo-600 border-indigo-500 text-white" : undefined}
        >
          Vault
        </Button>

        {/* Export Button */}
        <Button
          variant="subtle"
          size="sm"
          icon={<Download className="w-3.5 h-3.5" />}
          disabled={!hasMessages}
          onClick={onExportChat}
        >
          Export
        </Button>

        {/* Clear Button */}
        <Button
          variant="danger"
          size="sm"
          icon={<Trash2 className="w-3.5 h-3.5" />}
          disabled={!hasMessages}
          onClick={onClearChat}
        >
          Clear
        </Button>
      </div>
    </header>
  );
};
