import React, { useState, useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import {
  Message,
  User,
  Chat,
  ModelConfig,
  AVAILABLE_MODELS,
  PERSONALITIES,
  Personality,
} from "./types";
import { friendlyError } from "./utils/errorUtils";
import { exportChatToMarkdown } from "./utils/exportUtils";
import { toggleSpeechSynthesis } from "./utils/speechUtils";

// Modular UI & Chat Components
import { LoginScreen } from "./components/chat/LoginScreen";
import { Sidebar } from "./components/chat/Sidebar";
import { Header } from "./components/chat/Header";
import { PersonalityBar } from "./components/chat/PersonalityBar";
import { ErrorBanner } from "./components/chat/ErrorBanner";
import { MessageList } from "./components/chat/MessageList";
import { MemoryVault } from "./components/chat/MemoryVault";
import { ChatInput, AttachedImage } from "./components/chat/ChatInput";

export default function App() {
  // ── Auth state ─────────────────────────────────────────────────────────────
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // ── Chat list (sidebar) ────────────────────────────────────────────────────
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // ── Messages state ─────────────────────────────────────────────────────────
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setModelUsed] = useState<string>("gemini-2.0-flash");

  // ── Features & Settings ───────────────────────────────────────────────────
  const [enableSearch, setEnableSearch] = useState(false);
  const [globalMemory, setGlobalMemory] = useState(false);
  const [currentPersonality, setCurrentPersonality] = useState<Personality>(PERSONALITIES[0]);
  const [attachedImage, setAttachedImage] = useState<AttachedImage | null>(null);

  // ── Model selector state ───────────────────────────────────────────────────
  const [selectedModel, setSelectedModel] = useState<ModelConfig>(AVAILABLE_MODELS[0]);
  const [providerStatus] = useState<Record<string, boolean>>({
    google: true,
    anthropic: false,
    openai: false,
  });
  const [showModelDropdown, setShowModelDropdown] = useState(false);

  // ── Interaction states ─────────────────────────────────────────────────────
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);

  // ── Memory Vault state ─────────────────────────────────────────────────────
  const [allMemories, setAllMemories] = useState<
    { id: string; text: string; source: string; created_at: string }[]
  >([]);
  const [showMemoryVault, setShowMemoryVault] = useState(false);
  const [manualMemoryText, setManualMemoryText] = useState("");
  const [isMemoriesLoading, setIsMemoriesLoading] = useState(false);
  const [isAddingMemory, setIsAddingMemory] = useState(false);

  // ── Refs ───────────────────────────────────────────────────────────────────
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // ── On mount: check auth ───────────────────────────────────────────────────
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.id) setUser(data);
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));
  }, []);

  // ── Once authenticated: load chat list & saved preferences ───────────────
  useEffect(() => {
    if (!user) return;
    loadChats();

    const savedSearch = localStorage.getItem("gc_search");
    const savedMemory = localStorage.getItem("gc_global_memory");
    const savedPers = localStorage.getItem("gc_personality");

    if (savedSearch) setEnableSearch(JSON.parse(savedSearch));
    if (savedMemory) setGlobalMemory(JSON.parse(savedMemory));
    if (savedPers) {
      const found = PERSONALITIES.find((p) => p.id === savedPers);
      if (found) setCurrentPersonality(found);
    }
  }, [user]);

  // ── Persist settings ───────────────────────────────────────────────────────
  useEffect(() => {
    localStorage.setItem("gc_search", JSON.stringify(enableSearch));
  }, [enableSearch]);

  useEffect(() => {
    localStorage.setItem("gc_global_memory", JSON.stringify(globalMemory));
  }, [globalMemory]);

  useEffect(() => {
    localStorage.setItem("gc_personality", currentPersonality.id);
  }, [currentPersonality]);

  // ── Scroll logic ───────────────────────────────────────────────────────────
  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    setShowScrollDown(scrollHeight - scrollTop - clientHeight > 300 && messages.length > 0);
  };

  // ── Chat CRUD API Handlers ─────────────────────────────────────────────────
  const loadChats = async () => {
    const res = await fetch("/api/chats");
    if (res.ok) {
      const data: Chat[] = await res.json();
      setChats(data);
    }
  };

  const createNewChat = async () => {
    const res = await fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New Chat" }),
    });
    if (res.ok) {
      const newChat: Chat = await res.json();
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(newChat.id);
      setMessages([]);
      setError(null);
    }
  };

  const selectChat = async (chatId: string) => {
    setActiveChatId(chatId);
    setMessages([]);
    setError(null);
    const res = await fetch(`/api/chats/${chatId}/messages`);
    if (res.ok) {
      const data = await res.json();
      setMessages(
        data.map((m: any) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          modelUsed: m.model_used,
          timestamp: new Date(m.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }))
      );
    }
  };

  const deleteChat = async (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Delete this chat and all its messages?")) return;
    await fetch(`/api/chats/${chatId}`, { method: "DELETE" });
    setChats((prev) => prev.filter((c) => c.id !== chatId));
    if (activeChatId === chatId) {
      setActiveChatId(null);
      setMessages([]);
    }
  };

  const clearCurrentChat = async () => {
    if (!activeChatId) return;
    if (!window.confirm("Clear all messages in this chat?")) return;
    await fetch(`/api/chats/${activeChatId}`, { method: "DELETE" });
    setChats((prev) => prev.filter((c) => c.id !== activeChatId));
    setActiveChatId(null);
    setMessages([]);
  };

  // ── Send message logic ─────────────────────────────────────────────────────
  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend !== undefined ? textToSend : input;
    if (!text.trim() && !attachedImage) return;

    if (!activeChatId) {
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New Chat" }),
      });
      if (!res.ok) return;
      const newChat: Chat = await res.json();
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(newChat.id);
      setTimeout(() => handleSendMessage(text), 50);
      return;
    }

    setIsLoading(true);
    setError(null);
    if (textToSend === undefined) setInput("");

    const userMsgId = "msg_" + Date.now();
    const newUserMsg: Message = {
      id: userMsgId,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      image: attachedImage
        ? { base64: attachedImage.base64, mimeType: attachedImage.mimeType }
        : undefined,
    };
    setMessages((prev) => [...prev, newUserMsg]);

    const currentAttachment = attachedImage;
    setAttachedImage(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          chatId: activeChatId,
          systemInstruction: currentPersonality.systemInstruction,
          enableSearch: enableSearch && selectedModel.supportsSearch,
          globalMemory,
          selectedModel: selectedModel.id,
          attachedImage: currentAttachment
            ? { base64: currentAttachment.base64, mimeType: currentAttachment.mimeType }
            : undefined,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to get response from Gemini");
      }

      const data = await response.json();

      if (data.modelUsed) setModelUsed(data.modelUsed);

      if (data.autoTitle) {
        setChats((prev) =>
          prev.map((c) => (c.id === activeChatId ? { ...c, title: data.autoTitle } : c))
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: "msg_" + (Date.now() + 1),
          role: "assistant",
          content: data.text,
          modelUsed: data.modelUsed,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          groundingMetadata: data.groundingMetadata,
          retrievedMemories: data.retrievedMemories,
        },
      ]);
    } catch (err: any) {
      const { msg } = friendlyError(err.message || "");
      setError(msg);
      if (textToSend === undefined) setInput(text);
    } fontally: {
      setIsLoading(false);
    }
  };

  // ── Logout ─────────────────────────────────────────────────────────────────
  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMessages([]);
    setChats([]);
    setActiveChatId(null);
  };

  // ── Image attachment handlers ─────────────────────────────────────────────
  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Image exceeds 8MB limit.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAttachedImage({ base64: reader.result, mimeType: file.type, name: file.name });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) handleImageFile(e.target.files[0]);
  };

  // ── Memory Vault API handlers ──────────────────────────────────────────────
  const fetchMemories = async () => {
    setIsMemoriesLoading(true);
    const res = await fetch("/api/memories");
    if (res.ok) setAllMemories(await res.json());
    setIsMemoriesLoading(false);
  };

  const handleAddManualMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manualMemoryText.trim().length < 5) return;
    setIsAddingMemory(true);
    const res = await fetch("/api/memories/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: manualMemoryText.trim() }),
    });
    if (res.ok) {
      setManualMemoryText("");
      fetchMemories();
    }
    setIsAddingMemory(false);
  };

  const handleDeleteMemory = async (id: string) => {
    if (!window.confirm("Delete this memory?")) return;
    await fetch(`/api/memories/${id}`, { method: "DELETE" });
    fetchMemories();
  };

  const handleClearAllMemories = async () => {
    if (!window.confirm("Clear all memories?")) return;
    await fetch("/api/memories", { method: "DELETE" });
    setAllMemories([]);
  };

  // ── Copy & Speech helpers ──────────────────────────────────────────────────
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleToggleSpeak = (text: string, id: string) => {
    toggleSpeechSynthesis(text, id, speakingId, setSpeakingId);
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  if (authLoading) {
    return (
      <div
        className="flex items-center justify-center min-h-screen"
        style={{ background: "radial-gradient(circle at top left, #1e1b4b, #020617)" }}
      >
        <div className="flex flex-col items-center gap-3">
          <Sparkles className="w-8 h-8 text-indigo-400 animate-pulse" />
          <p className="text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  return (
    <div
      className={`flex h-screen text-slate-100 font-sans overflow-hidden ${
        isDragging ? "ring-2 ring-inset ring-indigo-400" : ""
      }`}
      style={{
        background:
          "radial-gradient(circle at top left, #1e1b4b, #020617), radial-gradient(circle at bottom right, #312e81, #020617)",
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files[0]) handleImageFile(e.dataTransfer.files[0]);
      }}
    >
      {/* Sidebar */}
      <Sidebar
        sidebarOpen={sidebarOpen}
        chats={chats}
        activeChatId={activeChatId}
        user={user}
        onNewChat={createNewChat}
        onSelectChat={selectChat}
        onDeleteChat={deleteChat}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Header */}
        <Header
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((p) => !p)}
          activeChatId={activeChatId}
          chats={chats}
          selectedModel={selectedModel}
          onSelectModel={setSelectedModel}
          providerStatus={providerStatus}
          showModelDropdown={showModelDropdown}
          onToggleModelDropdown={() => setShowModelDropdown((p) => !p)}
          onCloseModelDropdown={() => setShowModelDropdown(false)}
          globalMemory={globalMemory}
          onToggleGlobalMemory={setGlobalMemory}
          showMemoryVault={showMemoryVault}
          onToggleMemoryVault={() => {
            setShowMemoryVault((p) => !p);
            if (!showMemoryVault) fetchMemories();
          }}
          onExportChat={() => exportChatToMarkdown(messages, currentPersonality)}
          onClearChat={clearCurrentChat}
          hasMessages={messages.length > 0}
        />

        {/* Personality selection row */}
        <PersonalityBar
          currentPersonality={currentPersonality}
          onSelectPersonality={setCurrentPersonality}
        />

        {/* Main section (Message Stream + Memory Vault panel) */}
        <main className="flex-1 flex overflow-hidden relative">
          <div className="flex-1 flex flex-col overflow-hidden relative">
            {/* Error Banner */}
            <ErrorBanner
              error={error}
              onClearError={() => setError(null)}
              onRetry={handleSendMessage}
            />

            {/* Message Stream */}
            <MessageList
              activeChatId={activeChatId}
              messages={messages}
              user={user}
              currentPersonality={currentPersonality}
              globalMemory={globalMemory}
              isLoading={isLoading}
              copiedId={copiedId}
              speakingId={speakingId}
              showScrollDown={showScrollDown}
              onSendMessage={handleSendMessage}
              onNewChat={createNewChat}
              onCopy={handleCopy}
              onToggleSpeak={handleToggleSpeak}
              onScrollBottom={scrollToBottom}
              chatContainerRef={chatContainerRef}
              messagesEndRef={messagesEndRef}
              onScroll={handleScroll}
            />
          </div>

          {/* Memory Vault Side Panel */}
          <MemoryVault
            showMemoryVault={showMemoryVault}
            onClose={() => setShowMemoryVault(false)}
            globalMemory={globalMemory}
            allMemories={allMemories}
            isMemoriesLoading={isMemoriesLoading}
            manualMemoryText={manualMemoryText}
            setManualMemoryText={setManualMemoryText}
            isAddingMemory={isAddingMemory}
            onFetchMemories={fetchMemories}
            onAddManualMemory={handleAddManualMemory}
            onDeleteMemory={handleDeleteMemory}
            onClearAllMemories={handleClearAllMemories}
          />
        </main>

        {/* Footer Input Bar */}
        <ChatInput
          input={input}
          setInput={setInput}
          enableSearch={enableSearch}
          onToggleSearch={setEnableSearch}
          attachedImage={attachedImage}
          setAttachedImage={setAttachedImage}
          activeChatId={activeChatId}
          isLoading={isLoading}
          currentPersonality={currentPersonality}
          onSendMessage={handleSendMessage}
          onFileChange={handleFileChange}
        />
      </div>
    </div>
  );
}
