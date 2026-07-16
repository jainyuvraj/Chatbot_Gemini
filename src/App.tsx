import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Send,
  Sparkles,
  Search,
  Trash2,
  Download,
  Image,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Globe,
  X,
  RefreshCw,
  Info,
  ArrowDown,
  Brain,
  Database,
  Plus,
  LogOut,
  MessageSquare,
  ChevronLeft,
  Zap,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Markdown from "react-markdown";

import {
  Message,
  User,
  Chat,
  PERSONALITIES,
  Personality,
  STARTER_PROMPTS,
  StarterPrompt,
} from "./types";

// ─── Auth Gate ────────────────────────────────────────────────────────────────

function LoginScreen() {
  return (
    <div
      className="flex items-center justify-center min-h-screen"
      style={{
        background:
          "radial-gradient(circle at 20% 20%, #1e1b4b 0%, #020617 50%), radial-gradient(circle at 80% 80%, #312e81 0%, #020617 50%)",
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="flex flex-col items-center gap-8 p-10 max-w-md w-full mx-4"
      >
        {/* Logo */}
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-indigo-500/20 rounded-3xl blur-2xl scale-150" />
            <div className="relative bg-gradient-to-br from-indigo-500 to-violet-600 text-white p-5 rounded-2xl shadow-2xl shadow-indigo-500/30">
              <Sparkles className="w-10 h-10" />
            </div>
          </div>
          <div className="text-center">
            <h1 className="text-3xl font-bold text-white tracking-tight">Gemini Chatbot</h1>
            <p className="text-slate-400 mt-2 text-sm">
              Your personal AI with semantic memory & multi-chat history
            </p>
          </div>
        </div>

        {/* Features */}
        <div className="w-full space-y-2.5">
          {[
            { icon: "🧠", text: "Semantic memory across all your chats" },
            { icon: "💬", text: "Separate context per chat session" },
            { icon: "🔍", text: "Google Search grounding (live data)" },
            { icon: "🖼️", text: "Multimodal — send images to analyze" },
          ].map((f, i) => (
            <div
              key={i}
              className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-300"
            >
              <span className="text-lg">{f.icon}</span>
              <span>{f.text}</span>
            </div>
          ))}
        </div>

        {/* Sign in Button */}
        <a
          href="/api/auth/google"
          id="google-signin-btn"
          className="w-full flex items-center justify-center gap-3 bg-white text-slate-800 font-semibold px-6 py-3.5 rounded-xl hover:bg-slate-100 transition shadow-lg shadow-black/20 text-sm"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          Continue with Google
        </a>

        <p className="text-xs text-slate-500 text-center">
          By signing in, your chats and memories are stored securely and privately per account.
        </p>
      </motion.div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  // ── Auth state ─────────────────────────────────────────────────────────────
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // ── Chat list (sidebar) ────────────────────────────────────────────────────
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // ── Messages ───────────────────────────────────────────────────────────────
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Features ───────────────────────────────────────────────────────────────
  const [enableSearch, setEnableSearch] = useState(false);
  const [globalMemory, setGlobalMemory] = useState(false); // Memory toggle
  const [currentPersonality, setCurrentPersonality] = useState<Personality>(PERSONALITIES[0]);
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);

  // ── UI state ───────────────────────────────────────────────────────────────
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);

  // ── Memory Vault ───────────────────────────────────────────────────────────
  const [allMemories, setAllMemories] = useState<
    { id: string; text: string; source: string; created_at: string }[]
  >([]);
  const [showMemoryVault, setShowMemoryVault] = useState(false);
  const [manualMemoryText, setManualMemoryText] = useState("");
  const [isMemoriesLoading, setIsMemoriesLoading] = useState(false);
  const [isAddingMemory, setIsAddingMemory] = useState(false);

  // ── Refs ───────────────────────────────────────────────────────────────────
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  // ── Once authenticated: load chat list ─────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    loadChats();
    // restore last settings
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
  useEffect(() => { localStorage.setItem("gc_search", JSON.stringify(enableSearch)); }, [enableSearch]);
  useEffect(() => { localStorage.setItem("gc_global_memory", JSON.stringify(globalMemory)); }, [globalMemory]);
  useEffect(() => { localStorage.setItem("gc_personality", currentPersonality.id); }, [currentPersonality]);

  // ── Scroll ─────────────────────────────────────────────────────────────────
  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  useEffect(() => { scrollToBottom(); }, [messages, isLoading]);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    setShowScrollDown(scrollHeight - scrollTop - clientHeight > 300 && messages.length > 0);
  };

  // ── Load chats ─────────────────────────────────────────────────────────────
  const loadChats = async () => {
    const res = await fetch("/api/chats");
    if (res.ok) {
      const data: Chat[] = await res.json();
      setChats(data);
    }
  };

  // ── Create new chat ────────────────────────────────────────────────────────
  const createNewChat = async () => {
    const res = await fetch("/api/chats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "New Chat" }) });
    if (res.ok) {
      const newChat: Chat = await res.json();
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(newChat.id);
      setMessages([]);
      setError(null);
    }
  };

  // ── Select a chat from sidebar ─────────────────────────────────────────────
  const selectChat = async (chatId: string) => {
    setActiveChatId(chatId);
    setMessages([]);
    setError(null);
    const res = await fetch(`/api/chats/${chatId}/messages`);
    if (res.ok) {
      const data = await res.json();
      // Convert DB messages to UI Message format
      setMessages(
        data.map((m: any) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: new Date(m.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }))
      );
    }
  };

  // ── Delete a chat ──────────────────────────────────────────────────────────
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

  // ── Send message ───────────────────────────────────────────────────────────
  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend !== undefined ? textToSend : input;
    if (!text.trim() && !attachedImage) return;
    if (!activeChatId) {
      // Auto-create a chat if none is selected
      const res = await fetch("/api/chats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "New Chat" }) });
      if (!res.ok) return;
      const newChat: Chat = await res.json();
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(newChat.id);
      // recurse with new chat id set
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
      image: attachedImage ? { base64: attachedImage.base64, mimeType: attachedImage.mimeType } : undefined,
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
          enableSearch,
          globalMemory,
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

      // If this was the first message, update chat title in sidebar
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
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          groundingMetadata: data.groundingMetadata,
          retrievedMemories: data.retrievedMemories,
        },
      ]);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
      if (textToSend === undefined) setInput(text);
    } finally {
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

  // ── Image handling ─────────────────────────────────────────────────────────
  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) { setError("Please upload an image file."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("Image exceeds 8MB limit."); return; }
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

  // ── Memory vault ───────────────────────────────────────────────────────────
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
    if (res.ok) { setManualMemoryText(""); fetchMemories(); }
    setIsAddingMemory(false);
  };

  const handleDeleteMemory = async (id: string) => {
    if (!window.confirm("Delete this memory?")) return;
    await fetch(`/api/memories/${id}`, { method: "DELETE" });
    fetchMemories();
  };

  // ── Copy / Speak ───────────────────────────────────────────────────────────
  const handleCopyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleToggleSpeak = (text: string, id: string) => {
    if (!("speechSynthesis" in window)) return;
    if (speakingId === id) { window.speechSynthesis.cancel(); setSpeakingId(null); return; }
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*_`#\-+]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/```[\s\S]*?```/g, "[Code]");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.onend = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  // ── Export ─────────────────────────────────────────────────────────────────
  const handleExportChat = () => {
    if (messages.length === 0) return;
    let md = `# Chat Export (${currentPersonality.name})\nExported: ${new Date().toLocaleString()}\n\n---\n\n`;
    messages.forEach((msg) => {
      md += `### **${msg.role === "user" ? "You" : "Gemini"}** *(${msg.timestamp})*\n\n${msg.content}\n\n---\n\n`;
    });
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `chat-${Date.now()}.md`;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: "radial-gradient(circle at top left, #1e1b4b, #020617)" }}>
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
      className={`flex h-screen text-slate-100 font-sans overflow-hidden ${isDragging ? "ring-2 ring-inset ring-indigo-400" : ""}`}
      style={{ background: "radial-gradient(circle at top left, #1e1b4b, #020617), radial-gradient(circle at bottom right, #312e81, #020617)" }}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
      onDrop={(e) => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files[0]) handleImageFile(e.dataTransfer.files[0]); }}
    >
      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="flex flex-col bg-slate-950/80 backdrop-blur-xl border-r border-white/10 overflow-hidden shrink-0"
          >
            {/* Sidebar header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="bg-indigo-600 p-1.5 rounded-lg">
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="text-sm font-semibold text-white">Gemini</span>
              </div>
              <button
                onClick={createNewChat}
                id="new-chat-btn"
                className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1.5 rounded-lg transition shadow-lg shadow-indigo-600/20"
                title="New Chat"
              >
                <Plus className="w-3.5 h-3.5" />
                New
              </button>
            </div>

            {/* Chat list */}
            <div className="flex-1 overflow-y-auto py-2 space-y-0.5 px-2" style={{ scrollbarWidth: "thin" }}>
              {chats.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-8 px-4">
                  <MessageSquare className="w-6 h-6 mx-auto mb-2 text-slate-600" />
                  No chats yet. Click "New" to start!
                </div>
              ) : (
                chats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => selectChat(chat.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition group flex items-center justify-between gap-2 ${
                      activeChatId === chat.id
                        ? "bg-indigo-600/20 border border-indigo-500/30 text-white"
                        : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                    }`}
                  >
                    <span className="truncate flex-1">{chat.title}</span>
                    <button
                      onClick={(e) => deleteChat(chat.id, e)}
                      className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 p-0.5 rounded transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </button>
                ))
              )}
            </div>

            {/* User profile at bottom */}
            <div className="p-3 border-t border-white/10 shrink-0">
              <div className="flex items-center gap-2.5 px-1">
                {user.picture ? (
                  <img src={user.picture} alt={user.name} className="w-7 h-7 rounded-full border border-white/20" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">
                    {user.name?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-200 truncate">{user.name}</p>
                  <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-white/5 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── Main Content ─────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Header */}
        <header className="bg-slate-950/20 backdrop-blur-md border-b border-white/10 px-4 py-3 flex items-center justify-between gap-3 shrink-0 z-10">
          <div className="flex items-center gap-3">
            {/* Sidebar toggle */}
            <button
              onClick={() => setSidebarOpen((p) => !p)}
              className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition"
              title="Toggle sidebar"
            >
              <ChevronLeft className={`w-4 h-4 transition-transform ${sidebarOpen ? "" : "rotate-180"}`} />
            </button>
            <div>
              <h1 className="font-semibold text-base text-white flex items-center gap-2">
                {activeChatId
                  ? chats.find((c) => c.id === activeChatId)?.title || "Chat"
                  : "Gemini Chatbot"}
                <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-500/30">
                  Gemini 2.0 Flash
                </span>
              </h1>
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex items-center flex-wrap gap-2">
            {/* Memory Toggle */}
            <button
              onClick={() => setGlobalMemory((p) => !p)}
              id="memory-toggle-btn"
              title={globalMemory ? "Global memory ON — recalling memories across all chats" : "Memory OFF — using current chat only"}
              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border transition cursor-pointer ${
                globalMemory
                  ? "bg-violet-600/80 border-violet-500 text-white shadow-lg shadow-violet-500/20"
                  : "bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <Brain className={`w-3.5 h-3.5 ${globalMemory ? "animate-pulse" : ""}`} />
              <span>Memory {globalMemory ? "ON" : "OFF"}</span>
              {/* Toggle pill */}
              <span className={`ml-1 relative inline-flex h-4 w-7 rounded-full transition-colors ${globalMemory ? "bg-violet-400" : "bg-white/20"}`}>
                <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform ${globalMemory ? "translate-x-3.5" : "translate-x-0.5"}`} />
              </span>
            </button>

            {/* Memory Vault */}
            <button
              onClick={() => { setShowMemoryVault((p) => !p); if (!showMemoryVault) fetchMemories(); }}
              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border transition cursor-pointer ${
                showMemoryVault ? "bg-indigo-600 border-indigo-500 text-white" : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Vault</span>
            </button>

            <button onClick={handleExportChat} disabled={messages.length === 0} className="flex items-center gap-1.5 text-xs text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 px-3 py-2 rounded-lg transition">
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>

            <button
              onClick={async () => {
                if (!activeChatId) return;
                if (!window.confirm("Clear all messages in this chat?")) return;
                // We delete and recreate the chat to clear messages
                await fetch(`/api/chats/${activeChatId}`, { method: "DELETE" });
                setChats((prev) => prev.filter((c) => c.id !== activeChatId));
                setActiveChatId(null);
                setMessages([]);
              }}
              disabled={messages.length === 0}
              className="flex items-center gap-1.5 text-xs text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 disabled:opacity-50 px-3 py-2 rounded-lg transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </header>

        {/* Personality bar */}
        <section className="bg-white/5 border-b border-white/10 p-2.5 flex items-center gap-2 flex-wrap shrink-0">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-1">Personality:</span>
          {PERSONALITIES.map((pers) => (
            <button
              key={pers.id}
              onClick={() => setCurrentPersonality(pers)}
              className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition ${
                currentPersonality.id === pers.id
                  ? "bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/25"
                  : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
              }`}
              title={pers.description}
            >
              <span>{pers.emoji}</span>
              <span>{pers.name}</span>
            </button>
          ))}
        </section>

        {/* Main: Chat + Vault */}
        <main className="flex-1 flex overflow-hidden relative">

          {/* Chat area */}
          <div className="flex-1 flex flex-col overflow-hidden relative border-r border-white/5">

            {/* Error bar */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                  className="bg-rose-950/80 border-b border-rose-500/30 px-4 py-2.5 flex items-center justify-between text-rose-300 text-xs z-20"
                >
                  <div className="flex items-center gap-2"><Info className="w-3.5 h-3.5 text-rose-400 shrink-0" /><span>{error}</span></div>
                  <button onClick={() => setError(null)}><X className="w-4 h-4" /></button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages */}
            <div
              ref={chatContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto px-4 py-6 space-y-6"
              style={{ scrollbarWidth: "thin" }}
            >
              {!activeChatId || messages.length === 0 ? (
                /* Welcome screen */
                <div className="max-w-2xl mx-auto text-center py-8 space-y-8">
                  <div className="space-y-3">
                    <div className="inline-flex items-center justify-center bg-indigo-500/10 text-indigo-400 w-16 h-16 rounded-2xl mb-2 border border-indigo-500/20 shadow-lg">
                      <Sparkles className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">
                      {activeChatId ? "Start the conversation!" : "Welcome back, " + user.name.split(" ")[0] + "!"}
                    </h2>
                    <p className="text-slate-300 text-sm max-w-md mx-auto">
                      {activeChatId
                        ? "This is a fresh chat. Ask anything — your context is isolated from other chats."
                        : "Select a chat from the sidebar or start a new one."}
                    </p>
                    {/* Memory status hint */}
                    <div className={`inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border ${
                      globalMemory ? "bg-violet-500/10 border-violet-500/30 text-violet-300" : "bg-white/5 border-white/10 text-slate-400"
                    }`}>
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
                          onClick={() => handleSendMessage(s.prompt)}
                          className="flex items-start text-left gap-3 bg-white/5 border border-white/10 hover:border-indigo-500/50 hover:bg-white/10 text-slate-200 p-3 rounded-xl hover:-translate-y-0.5 transition"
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
                    <button
                      onClick={createNewChat}
                      className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition shadow-lg shadow-indigo-500/25"
                    >
                      <Plus className="w-4 h-4" />
                      Start New Chat
                    </button>
                  )}
                </div>
              ) : (
                /* Message list */
                <div className="max-w-3xl mx-auto space-y-6">
                  {messages.map((msg) => {
                    const isUser = msg.role === "user";
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex gap-3.5 ${isUser ? "justify-end" : "justify-start"}`}
                      >
                        {!isUser && (
                          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
                            <span className="text-xs font-bold">{currentPersonality.emoji}</span>
                          </div>
                        )}
                        <div className={`flex flex-col max-w-[85%] ${isUser ? "items-end" : "items-start"}`}>
                          {msg.image && (
                            <div className="mb-2 rounded-xl overflow-hidden border border-white/10 max-w-sm shadow-xl">
                              <img src={msg.image.base64} alt="Uploaded" className="max-h-60 object-contain w-full bg-white/5" referrerPolicy="no-referrer" />
                            </div>
                          )}
                          <div className={`p-4 rounded-2xl shadow-lg ${
                            isUser
                              ? "bg-indigo-600 text-white rounded-tr-none"
                              : "bg-white/5 border border-white/10 text-slate-100 rounded-tl-none backdrop-blur-xl"
                          }`}>
                            {isUser ? (
                              <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                            ) : (
                              <div className="markdown-body prose max-w-none text-sm space-y-2 leading-relaxed">
                                <Markdown
                                  components={{
                                    h1: ({ children }) => <h1 className="text-lg font-bold text-white mt-4 mb-2">{children}</h1>,
                                    h2: ({ children }) => <h2 className="text-base font-bold text-white mt-3 mb-1.5">{children}</h2>,
                                    h3: ({ children }) => <h3 className="text-sm font-bold text-white mt-2.5 mb-1">{children}</h3>,
                                    p: ({ children }) => <p className="mb-2.5 last:mb-0 text-slate-200">{children}</p>,
                                    ul: ({ children }) => <ul className="list-disc pl-5 mb-3.5 space-y-1 text-slate-200">{children}</ul>,
                                    ol: ({ children }) => <ol className="list-decimal pl-5 mb-3.5 space-y-1 text-slate-200">{children}</ol>,
                                    li: ({ children }) => <li className="text-sm text-slate-300">{children}</li>,
                                    code: ({ children }) => <code className="bg-white/10 text-indigo-200 border border-white/5 px-1 py-0.5 rounded text-xs font-mono">{children}</code>,
                                    pre: ({ children }) => <pre className="bg-slate-950/60 text-slate-100 p-3.5 rounded-xl overflow-x-auto my-3 text-xs font-mono border border-white/10">{children}</pre>,
                                    table: ({ children }) => <div className="overflow-x-auto my-4"><table className="min-w-full divide-y divide-white/10 border border-white/10 rounded-lg text-xs">{children}</table></div>,
                                    th: ({ children }) => <th className="bg-white/5 px-3 py-2 text-left font-semibold text-slate-200 border-b border-white/10">{children}</th>,
                                    td: ({ children }) => <td className="px-3 py-1.5 border-b border-white/5 text-slate-300">{children}</td>,
                                    blockquote: ({ children }) => <blockquote className="border-l-4 border-indigo-500 pl-4 italic text-slate-400 my-2">{children}</blockquote>,
                                  }}
                                >
                                  {msg.content}
                                </Markdown>
                              </div>
                            )}
                          </div>

                          {/* Citations */}
                          {!isUser && msg.groundingMetadata?.groundingChunks && msg.groundingMetadata.groundingChunks.length > 0 && (
                            <div className="mt-2.5 w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs space-y-2">
                              <div className="flex items-center gap-1.5 font-semibold text-slate-300 text-[11px] uppercase tracking-wider">
                                <Globe className="w-3.5 h-3.5 text-indigo-400" />
                                <span>Search Grounding Citations</span>
                              </div>
                              <ul className="space-y-1">
                                {msg.groundingMetadata.groundingChunks.map((chunk, cidx) => (
                                  chunk.web ? (
                                    <li key={cidx}>
                                      <a href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="text-indigo-300 hover:underline text-xs truncate block">
                                        [{cidx + 1}] {chunk.web.title || chunk.web.uri}
                                      </a>
                                    </li>
                                  ) : null
                                ))}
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
                                  <li key={mem.id} className="text-slate-300 bg-white/5 p-2 rounded-lg flex flex-col gap-1">
                                    <p className="leading-relaxed">"{mem.text}"</p>
                                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                                      <span className="capitalize">Source: {mem.source}</span>
                                      <span className="bg-violet-500/20 text-violet-300 border border-violet-500/30 px-1.5 py-0.5 rounded-full">
                                        {(mem.similarity * 100).toFixed(0)}% match
                                      </span>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Bubble actions */}
                          <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400 px-1">
                            <span>{msg.timestamp}</span>
                            {!isUser && (
                              <>
                                <span className="text-slate-600">|</span>
                                <button onClick={() => handleCopyToClipboard(msg.content, msg.id)} className="hover:text-slate-200 flex items-center gap-1 transition">
                                  {copiedId === msg.id ? <><Check className="w-3 h-3 text-emerald-400" /><span className="text-emerald-400">Copied</span></> : <><Copy className="w-3 h-3" /><span>Copy</span></>}
                                </button>
                                <span className="text-slate-600">|</span>
                                <button onClick={() => handleToggleSpeak(msg.content, msg.id)} className={`flex items-center gap-1 transition ${speakingId === msg.id ? "text-indigo-400" : "hover:text-slate-200"}`}>
                                  {speakingId === msg.id ? <><VolumeX className="w-3.5 h-3.5 animate-pulse" /><span>Stop</span></> : <><Volume2 className="w-3.5 h-3.5" /><span>Speak</span></>}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        {isUser && (
                          <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-indigo-500 shadow-lg">
                            {user.picture
                              ? <img src={user.picture} alt={user.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              : <div className="w-full h-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">{user.name?.charAt(0)}</div>
                            }
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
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
                        <span key={delay} className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Scroll to bottom */}
            <AnimatePresence>
              {showScrollDown && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                  onClick={scrollToBottom}
                  className="absolute bottom-24 right-4 bg-white/10 backdrop-blur-lg hover:bg-white/25 text-white border border-white/10 p-2.5 rounded-full shadow-lg z-10"
                >
                  <ArrowDown className="w-4 h-4" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {/* Memory Vault Panel */}
          <AnimatePresence>
            {showMemoryVault && (
              <motion.aside
                initial={{ opacity: 0, x: 300 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 300 }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="w-full sm:w-[380px] bg-slate-950/95 backdrop-blur-3xl border-l border-white/10 flex flex-col z-30 shrink-0 overflow-hidden"
              >
                <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-violet-400" />
                    <div>
                      <h3 className="font-semibold text-sm text-white">Memory Vault</h3>
                      <p className="text-[11px] text-slate-400">Your global semantic memories</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={fetchMemories} className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition"><RefreshCw className="w-4 h-4" /></button>
                    <button onClick={() => setShowMemoryVault(false)} className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition"><X className="w-4 h-4" /></button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-5" style={{ scrollbarWidth: "thin" }}>
                  {/* Memory toggle status */}
                  <div className={`rounded-xl p-3 text-xs border ${globalMemory ? "bg-violet-500/10 border-violet-500/25 text-violet-300" : "bg-white/5 border-white/10 text-slate-400"}`}>
                    <div className="flex items-center gap-2 font-semibold mb-1">
                      <Zap className="w-3.5 h-3.5" />
                      Memory is currently <span className={globalMemory ? "text-violet-200" : "text-slate-300"}>{globalMemory ? "ACTIVE" : "OFF"}</span>
                    </div>
                    <p>{globalMemory ? "Memories from all your chats are recalled when relevant." : "Toggle Memory ON in the header to enable cross-chat recall."}</p>
                  </div>

                  {/* Add memory */}
                  <form onSubmit={handleAddManualMemory} className="space-y-2">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Inject Custom Memory</label>
                    <div className="flex gap-2">
                      <input
                        value={manualMemoryText}
                        onChange={(e) => setManualMemoryText(e.target.value)}
                        placeholder="e.g. I prefer Python over JavaScript"
                        className="flex-1 bg-white/5 border border-white/10 focus:border-violet-500 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none transition placeholder-slate-500"
                      />
                      <button type="submit" disabled={isAddingMemory || manualMemoryText.trim().length < 5} className="bg-violet-600 hover:bg-violet-500 text-white p-1.5 rounded-lg transition disabled:opacity-40 cursor-pointer">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </form>

                  <hr className="border-white/10" />

                  {/* Memory list */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Saved Memories ({allMemories.length})</label>
                      {allMemories.length > 0 && (
                        <button onClick={async () => { if (!window.confirm("Clear all memories?")) return; await fetch("/api/memories", { method: "DELETE" }); setAllMemories([]); }} className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1">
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
                        <p className="text-[11px]">Chat with Memory ON to start building your semantic index.</p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1" style={{ scrollbarWidth: "thin" }}>
                        {allMemories.map((mem) => (
                          <div key={mem.id} className="bg-white/5 border border-white/5 hover:border-white/10 rounded-xl p-3 space-y-2 relative group transition">
                            <button onClick={() => handleDeleteMemory(mem.id)} className="absolute top-2.5 right-2.5 text-slate-500 hover:text-red-400 p-1 rounded opacity-0 group-hover:opacity-100 transition">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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

                  <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-3.5 text-[11px] text-slate-400 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-indigo-300">
                      <Info className="w-3.5 h-3.5" />
                      <span>How it works</span>
                    </div>
                    <p>When Memory is ON, each message is embedded using <code className="bg-indigo-500/10 text-indigo-200 px-1 rounded font-mono">gemini-embedding-2-preview</code> and stored in Supabase pgvector. On your next message, we cosine-search your entire memory index and inject the top matches into Gemini's context.</p>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </main>

        {/* Footer / Input */}
        <footer className="bg-slate-950/40 backdrop-blur-xl border-t border-white/10 p-4 space-y-3 shrink-0">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-2 flex-wrap">
            {/* Search toggle */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setEnableSearch((p) => !p)}
                className={`relative inline-flex h-5 w-9 rounded-full border-2 border-transparent transition-colors ${enableSearch ? "bg-indigo-600" : "bg-white/10"}`}
              >
                <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${enableSearch ? "translate-x-4" : "translate-x-0"}`} />
              </button>
              <div className="flex items-center gap-1 text-xs text-slate-300">
                <Search className={`w-3.5 h-3.5 ${enableSearch ? "text-indigo-400 animate-pulse" : "text-slate-500"}`} />
                <span className={enableSearch ? "text-indigo-300 font-semibold" : "text-slate-400"}>Google Search</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-400 italic">
              {attachedImage
                ? <span className="text-indigo-300 font-semibold flex items-center gap-1"><Image className="w-3 h-3" /> "{attachedImage.name.substring(0, 20)}" ready</span>
                : <span>Drag & drop images or paste to attach</span>
              }
            </div>
          </div>

          {/* Input box */}
          <div className="max-w-3xl mx-auto relative">
            <AnimatePresence>
              {attachedImage && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  className="bg-white/5 border border-white/10 border-b-0 rounded-t-xl p-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2">
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-white/10">
                      <img src={attachedImage.base64} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-200 truncate max-w-[180px]">{attachedImage.name}</p>
                      <p className="text-[10px] text-indigo-300 uppercase font-mono">Ready</p>
                    </div>
                  </div>
                  <button onClick={() => { setAttachedImage(null); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="bg-white/10 hover:bg-white/20 text-slate-300 p-1.5 rounded-full transition">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className={`flex items-end gap-2 bg-white/5 border border-white/10 rounded-xl p-1.5 focus-within:ring-2 focus-within:ring-indigo-500/50 focus-within:border-indigo-500/50 focus-within:bg-white/10 transition-all ${attachedImage ? "rounded-t-none" : ""}`}>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
              <button onClick={() => fileInputRef.current?.click()} className="p-2.5 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg shrink-0 transition" title="Attach image">
                <Image className="w-4 h-4" />
              </button>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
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
              <button
                onClick={() => handleSendMessage()}
                disabled={(!input.trim() && !attachedImage) || isLoading || !activeChatId}
                className={`p-2.5 rounded-lg text-white font-medium shrink-0 transition-all flex items-center justify-center shadow-sm ${
                  (input.trim() || attachedImage) && !isLoading && activeChatId
                    ? "bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-500/25 active:scale-95"
                    : "bg-white/5 border border-white/5 text-slate-500 cursor-not-allowed opacity-50"
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
