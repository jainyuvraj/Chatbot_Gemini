import React, { useState, useEffect, useRef } from "react";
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
  Plus
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Markdown from "react-markdown";

import { 
  Message, 
  PERSONALITIES, 
  Personality, 
  STARTER_PROMPTS, 
  StarterPrompt 
} from "./types";

export default function App() {
  // State
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [enableSearch, setEnableSearch] = useState(false);
  const [currentPersonality, setCurrentPersonality] = useState<Personality>(PERSONALITIES[0]);
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);
  const [showScrollDown, setShowScrollDown] = useState(false);

  // Semantic Memory States
  const [allMemories, setAllMemories] = useState<{ id: string; text: string; timestamp: string; source: "user" | "assistant" | "manual" }[]>([]);
  const [showMemoryVault, setShowMemoryVault] = useState(false);
  const [manualMemoryText, setManualMemoryText] = useState("");
  const [memorySearchQuery, setMemorySearchQuery] = useState("");
  const [memorySearchResults, setMemorySearchResults] = useState<{ id: string; text: string; timestamp: string; similarity: number; source: "user" | "assistant" | "manual" }[] | null>(null);
  const [isMemoriesLoading, setIsMemoriesLoading] = useState(false);
  const [isSearchingMemories, setIsSearchingMemories] = useState(false);
  const [isAddingMemory, setIsAddingMemory] = useState(false);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Load chat from localStorage on mount
  useEffect(() => {
    try {
      const savedMessages = localStorage.getItem("gemini_chat_messages");
      if (savedMessages) {
        setMessages(JSON.parse(savedMessages));
      }
      
      const savedSearch = localStorage.getItem("gemini_chat_search_enabled");
      if (savedSearch) {
        setEnableSearch(JSON.parse(savedSearch));
      }

      const savedPersId = localStorage.getItem("gemini_chat_personality_id");
      if (savedPersId) {
        const found = PERSONALITIES.find(p => p.id === savedPersId);
        if (found) setCurrentPersonality(found);
      }
    } catch (e) {
      console.error("Failed to load initial data", e);
    }

    // Ping server health
    fetch("/api/health")
      .then(res => res.json())
      .then(data => {
        setServerOnline(data.status === "ok" && data.hasApiKey);
        if (!data.hasApiKey) {
          setError("GEMINI_API_KEY is not defined in the backend environment. Please configure it in your Secrets panel.");
        }
      })
      .catch(err => {
        console.error("Backend healthcheck failed:", err);
        setServerOnline(false);
        setError("Could not connect to the backend server. Make sure the server is fully started.");
      });
  }, []);

  // Save messages to localStorage
  useEffect(() => {
    localStorage.setItem("gemini_chat_messages", JSON.stringify(messages));
  }, [messages]);

  // Save settings
  useEffect(() => {
    localStorage.setItem("gemini_chat_search_enabled", JSON.stringify(enableSearch));
  }, [enableSearch]);

  useEffect(() => {
    localStorage.setItem("gemini_chat_personality_id", currentPersonality.id);
  }, [currentPersonality]);

  // Monitor scrolling to show "Scroll Down" button
  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    // Show button if user scrolled up more than 300px from the bottom
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 300;
    setShowScrollDown(!isAtBottom && messages.length > 0);
  };

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Handle Drag & Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleImageFile(files[0]);
    }
  };

  // Handle file input selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleImageFile(files[0]);
    }
  };

  // Process selected image
  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPEG, WEBP, etc.)");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setError("Image size exceeds 8MB limit.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAttachedImage({
          base64: reader.result,
          mimeType: file.type,
          name: file.name
        });
      }
    };
    reader.onerror = () => {
      setError("Failed to read image file.");
    };
    reader.readAsDataURL(file);
  };

  // Clear attached image
  const removeAttachedImage = () => {
    setAttachedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Send message
  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend !== undefined ? textToSend : input;
    if (!text.trim() && !attachedImage) return;

    // Check online status
    if (serverOnline === false) {
      setError("The server appears offline. Verify server status and keys.");
      return;
    }

    // Set loading state and clear input / preview
    setIsLoading(true);
    setError(null);
    if (textToSend === undefined) setInput("");

    // Create user message object
    const userMessageId = "msg_" + Date.now();
    const newUserMsg: Message = {
      id: userMessageId,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      image: attachedImage ? {
        base64: attachedImage.base64,
        mimeType: attachedImage.mimeType
      } : undefined
    };

    // Append user message immediately
    const updatedMessages = [...messages, newUserMsg];
    setMessages(updatedMessages);

    // Save image ref to include in call, then clear UI attachment
    const currentAttachment = attachedImage;
    setAttachedImage(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: text,
          history: messages, // Send history (which doesn't include the current user message yet)
          systemInstruction: currentPersonality.systemInstruction,
          enableSearch,
          attachedImage: currentAttachment ? {
            base64: currentAttachment.base64,
            mimeType: currentAttachment.mimeType
          } : undefined
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch response from Gemini API");
      }

      const data = await response.json();

      // Create AI response message
      const aiMessage: Message = {
        id: "msg_" + (Date.now() + 1),
        role: "assistant",
        content: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        groundingMetadata: data.groundingMetadata,
        retrievedMemories: data.retrievedMemories
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred. Please try again.");
      // Keep user's input intact so they can retry
      if (textToSend === undefined) setInput(text);
    } finally {
      setIsLoading(false);
    }
  };

  // Clear Chat history
  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to clear your conversation history?")) {
      setMessages([]);
      setError(null);
      if (speakingId) {
        window.speechSynthesis?.cancel();
        setSpeakingId(null);
      }
    }
  };

  // Copy code/text to clipboard
  const handleCopyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
      })
      .catch(err => {
        console.error("Failed to copy", err);
      });
  };

  // Text to Speech
  const handleToggleSpeak = (text: string, id: string) => {
    if (!("speechSynthesis" in window)) {
      alert("Text-to-speech is not supported in your browser.");
      return;
    }

    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();

    // Clean markdown before speaking
    const cleanText = text
      .replace(/[*_`#\-+]/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/```[\s\S]*?```/g, "[Code snippet]");

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  // Export Chat to Markdown
  const handleExportChat = () => {
    if (messages.length === 0) return;

    let mdContent = `# Chat Session with Gemini AI (${currentPersonality.name})\n`;
    mdContent += `Exported on: ${new Date().toLocaleString()}\n\n---\n\n`;

    messages.forEach(msg => {
      const sender = msg.role === "user" ? "User" : "Gemini";
      mdContent += `### **${sender}** *(${msg.timestamp})*\n\n`;
      if (msg.image) {
        mdContent += `*[Attached Image]* \n\n`;
      }
      mdContent += `${msg.content}\n\n`;
      
      // Grounding sources
      if (msg.groundingMetadata?.groundingChunks?.length) {
        mdContent += `*Sources:*\n`;
        msg.groundingMetadata.groundingChunks.forEach(chunk => {
          if (chunk.web) {
            mdContent += `- [${chunk.web.title}](${chunk.web.uri})\n`;
          }
        });
        mdContent += `\n`;
      }
      mdContent += `---\n\n`;
    });

    const blob = new Blob([mdContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gemini-chat-history-${Date.now()}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // --- SEMANTIC MEMORY VAULT ACTIONS ---

  // Fetch all memories
  const fetchMemories = async () => {
    try {
      setIsMemoriesLoading(true);
      const res = await fetch("/api/memories");
      if (res.ok) {
        const data = await res.json();
        setAllMemories(data);
      } else {
        const err = await res.json();
        setError(err.error || "Failed to load memories from vector database.");
      }
    } catch (err) {
      console.error("Failed to load memories:", err);
    } finally {
      setIsMemoriesLoading(false);
    }
  };

  // Add memory manually
  const handleAddManualMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualMemoryText.trim() || manualMemoryText.trim().length < 5) return;

    try {
      setIsAddingMemory(true);
      const res = await fetch("/api/memories/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: manualMemoryText.trim() })
      });

      if (res.ok) {
        setManualMemoryText("");
        await fetchMemories();
        setMemorySearchResults(null);
      } else {
        const err = await res.json();
        setError(err.error || "Failed to save manual semantic memory.");
      }
    } catch (err) {
      console.error("Add memory failed:", err);
    } finally {
      setIsAddingMemory(false);
    }
  };

  // Delete memory
  const handleDeleteMemory = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this memory from the vector database? The bot will no longer recall this fact.")) return;

    try {
      const res = await fetch(`/api/memories/${id}`, {
        method: "DELETE"
      });

      if (res.ok) {
        await fetchMemories();
        if (memorySearchResults) {
          setMemorySearchResults(prev => prev ? prev.filter(m => m.id !== id) : null);
        }
      } else {
        const err = await res.json();
        setError(err.error || "Failed to delete memory.");
      }
    } catch (err) {
      console.error("Delete memory failed:", err);
    }
  };

  // Clear all memories
  const handleClearAllMemories = async () => {
    if (!window.confirm("CRITICAL WARNING: This will permanently delete all vector memories from the database. This cannot be undone. Are you sure you want to clear all semantic memory?")) return;

    try {
      const res = await fetch("/api/memories", {
        method: "DELETE"
      });

      if (res.ok) {
        setAllMemories([]);
        setMemorySearchResults(null);
      } else {
        const err = await res.json();
        setError(err.error || "Failed to clear memory database.");
      }
    } catch (err) {
      console.error("Clear all memories failed:", err);
    }
  };

  // Search memories
  const handleSearchMemories = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memorySearchQuery.trim()) {
      setMemorySearchResults(null);
      return;
    }

    try {
      setIsSearchingMemories(true);
      const res = await fetch("/api/memories/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: memorySearchQuery.trim() })
      });

      if (res.ok) {
        const data = await res.json();
        setMemorySearchResults(data);
      } else {
        const err = await res.json();
        setError(err.error || "Semantic vector search failed.");
      }
    } catch (err) {
      console.error("Memory search failed:", err);
    } finally {
      setIsSearchingMemories(false);
    }
  };

  return (
    <div 
      className={`flex flex-col h-screen text-slate-100 font-sans transition-all duration-300 relative ${
        isDragging ? "scale-[0.99] border-2 border-dashed border-indigo-400" : ""
      }`}
      style={{
        background: "radial-gradient(circle at top left, #1e1b4b, #020617), radial-gradient(circle at bottom right, #312e81, #020617)"
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Header */}
      <header className="bg-slate-950/20 backdrop-blur-md border-b border-white/10 px-4 py-3.5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 text-white p-2.5 rounded-xl shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 id="app-title" className="font-semibold text-lg text-white tracking-tight flex items-center gap-2">
              Gemini Chatbot
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 font-medium px-2 py-0.5 rounded-full border border-indigo-500/30">
                Gemini 3.5 Flash
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Interactive workspace with free API grounding & personalities
            </p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Memory Vault button */}
          <button
            onClick={() => {
              setShowMemoryVault(prev => !prev);
              if (!showMemoryVault) {
                fetchMemories();
              }
            }}
            title="Open Semantic Memory Vault (Vector Database)"
            className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition border cursor-pointer ${
              showMemoryVault 
                ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/20" 
                : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>Memory Vault</span>
          </button>

          {/* Export button */}
          <button
            onClick={handleExportChat}
            disabled={messages.length === 0}
            title="Export chat history as Markdown"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 disabled:cursor-not-allowed px-3 py-2 rounded-lg transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Logs</span>
          </button>

          {/* Reset button */}
          <button
            onClick={handleClearHistory}
            disabled={messages.length === 0}
            title="Clear current session"
            className="flex items-center gap-1.5 text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 disabled:opacity-50 disabled:cursor-not-allowed px-3 py-2 rounded-lg transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Chat</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Chat Canvas (Left Panel) */}
        <div className="flex-1 flex flex-col overflow-hidden relative border-r border-white/5">
        
        {/* Error Notification Bar */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-rose-50 border-b border-rose-200 px-4 py-3 flex items-center justify-between text-rose-800 text-xs sm:text-sm font-medium z-20"
            >
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
              <button 
                onClick={() => setError(null)}
                className="text-rose-400 hover:text-rose-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Personality Config Panel */}
        <section className="bg-white/5 border-b border-white/10 backdrop-blur-md p-3 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
            <span>Bot Personality:</span>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full md:w-auto">
            {PERSONALITIES.map((pers) => {
              const active = currentPersonality.id === pers.id;
              return (
                <button
                  key={pers.id}
                  onClick={() => {
                    setCurrentPersonality(pers);
                    setError(null);
                  }}
                  className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border transition ${
                    active 
                      ? "bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/25" 
                      : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white backdrop-blur-sm"
                  }`}
                  title={pers.description}
                >
                  <span className="text-sm">{pers.emoji}</span>
                  <span>{pers.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Chat Message Box */}
        <div 
          ref={chatContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 py-6 space-y-6 relative"
          style={{ scrollbarWidth: "thin" }}
        >
          {messages.length === 0 ? (
            /* Welcome / Onboarding Screen */
            <div className="max-w-2xl mx-auto text-center py-8 space-y-8">
              <div className="space-y-3">
                <div className="inline-flex items-center justify-center bg-indigo-500/10 text-indigo-400 w-16 h-16 rounded-2xl mb-2 border border-indigo-500/20 shadow-lg shadow-indigo-500/5">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-white tracking-tight">
                  Welcome to Gemini Chatbot!
                </h2>
                <p className="text-slate-300 text-sm max-w-md mx-auto">
                  Ask questions, debug code, analyze images, or browse real-time Google search indices in a highly interactive canvas.
                </p>
              </div>

              {/* Starter Prompt List */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  Try standard prompt seeds
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STARTER_PROMPTS.map((starter, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(starter.prompt)}
                      className="flex items-start text-left gap-3 bg-white/5 border border-white/10 hover:border-indigo-500/50 hover:bg-white/10 text-slate-200 hover:-translate-y-0.5 transition duration-200 backdrop-blur-md"
                    >
                      <span className="text-lg bg-white/10 p-1.5 rounded-lg shrink-0">{starter.icon}</span>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-200">{starter.label}</h4>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{starter.prompt}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Prompt Help */}
              <div className="inline-flex items-center gap-2 text-xs text-slate-300 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full backdrop-blur-md">
                <Info className="w-3.5 h-3.5 text-indigo-400" />
                <span>Drag and drop images directly into the box to start multimodal analysis!</span>
              </div>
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
                    {/* Bot Avatar */}
                    {!isUser && (
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20 shadow-lg shadow-indigo-500/5">
                        <span className="text-xs font-bold">{currentPersonality.emoji}</span>
                      </div>
                    )}

                    <div className={`flex flex-col max-w-[85%] ${isUser ? "items-end" : "items-start"}`}>
                      {/* Attached Image Preview in Message Bubble */}
                      {msg.image && (
                        <div className="mb-2 rounded-xl overflow-hidden border border-white/10 max-w-sm shadow-xl shadow-black/25">
                          <img 
                            src={msg.image.base64} 
                            alt="Uploaded attachment" 
                            className="max-h-60 object-contain w-full bg-white/5"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}

                      {/* Content Bubble */}
                      <div 
                        className={`p-4 rounded-2xl shadow-lg ${
                          isUser 
                            ? "bg-indigo-600 text-white rounded-tr-none shadow-indigo-600/15" 
                            : "bg-white/5 border border-white/10 text-slate-100 rounded-tl-none backdrop-blur-xl shadow-black/15"
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-white">{msg.content}</p>
                        ) : (
                          /* Markdown response rendering */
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
                                code: ({ children }) => <code className="bg-white/10 text-indigo-200 border border-white/5 px-1 py-0.5 rounded text-xs font-mono font-semibold">{children}</code>,
                                pre: ({ children }) => (
                                  <pre className="bg-slate-950/60 text-slate-100 p-3.5 rounded-xl overflow-x-auto my-3 text-xs font-mono border border-white/10 leading-normal select-all">
                                    {children}
                                  </pre>
                                ),
                                table: ({ children }) => (
                                  <div className="overflow-x-auto my-4">
                                    <table className="min-w-full divide-y divide-white/10 border border-white/10 rounded-lg text-xs">{children}</table>
                                  </div>
                                ),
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

                      {/* Web Search Citations Accordion */}
                      {!isUser && msg.groundingMetadata?.groundingChunks && msg.groundingMetadata.groundingChunks.length > 0 && (
                        <div className="mt-2.5 w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs space-y-2 backdrop-blur-md shadow-lg shadow-black/5">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-300 text-[11px] uppercase tracking-wider">
                            <Globe className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Search Grounding Citations</span>
                          </div>
                          
                          {/* Search Queries used */}
                          {msg.groundingMetadata.webSearchQueries && msg.groundingMetadata.webSearchQueries.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 items-center">
                              <span className="text-[10px] text-slate-400">Queries:</span>
                              {msg.groundingMetadata.webSearchQueries.map((query, qidx) => (
                                <span key={qidx} className="bg-white/5 px-2 py-0.5 rounded text-[10px] font-mono border border-white/10 text-slate-300">
                                  "{query}"
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Source list */}
                          <ul className="space-y-1 pt-1.5 border-t border-white/10 max-h-36 overflow-y-auto">
                            {msg.groundingMetadata.groundingChunks.map((chunk, cidx) => {
                              if (!chunk.web) return null;
                              return (
                                <li key={cidx} className="flex items-center justify-between gap-2">
                                  <a 
                                    href={chunk.web.uri} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-indigo-300 hover:text-indigo-200 hover:underline inline-flex items-center gap-1 font-medium truncate max-w-[85%]"
                                  >
                                    <span className="inline-flex items-center justify-center bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded text-[10px] w-4 h-4 shrink-0 font-bold">
                                      {cidx + 1}
                                    </span>
                                    <span className="truncate">{chunk.web.title || chunk.web.uri}</span>
                                  </a>
                                  <span className="text-[9px] text-slate-400 truncate max-w-[120px] font-mono">
                                    {new URL(chunk.web.uri).hostname}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}

                      {/* Recalled Semantic Memories from Vector DB */}
                      {!isUser && msg.retrievedMemories && msg.retrievedMemories.length > 0 && (
                        <div className="mt-2.5 w-full bg-indigo-500/5 border border-indigo-500/15 rounded-xl p-3 text-xs space-y-2 backdrop-blur-md shadow-lg shadow-black/5">
                          <div className="flex items-center gap-1.5 font-semibold text-indigo-300 text-[11px] uppercase tracking-wider">
                            <Brain className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Recalled Semantic Context</span>
                          </div>
                          <ul className="space-y-1.5 max-h-40 overflow-y-auto">
                            {msg.retrievedMemories.map((mem) => (
                              <li key={mem.id} className="text-slate-300 bg-white/5 border border-white/5 p-2 rounded-lg flex flex-col gap-1">
                                <p className="leading-relaxed font-sans">"{mem.text}"</p>
                                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-0.5">
                                  <span className="capitalize">Source: {mem.source}</span>
                                  <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded-full font-semibold">
                                    {(mem.similarity * 100).toFixed(0)}% Similarity
                                  </span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Bubble Action Controls */}
                      <div className="flex items-center gap-3.5 mt-2 text-[11px] text-slate-400 px-1">
                        <span>{msg.timestamp}</span>
                        {!isUser && (
                          <>
                            <span className="text-slate-600">|</span>
                            {/* Copy button */}
                            <button
                              onClick={() => handleCopyToClipboard(msg.content, msg.id)}
                              className="hover:text-slate-200 flex items-center gap-1 cursor-pointer transition"
                              title="Copy response to clipboard"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span className="text-emerald-500 font-medium">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            <span className="text-slate-600">|</span>
                            {/* Read Aloud button */}
                            <button
                              onClick={() => handleToggleSpeak(msg.content, msg.id)}
                              className={`flex items-center gap-1 cursor-pointer transition ${
                                speakingId === msg.id ? "text-indigo-400 font-medium" : "hover:text-slate-200"
                              }`}
                              title={speakingId === msg.id ? "Stop reading" : "Read aloud response"}
                            >
                              {speakingId === msg.id ? (
                                <>
                                  <VolumeX className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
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

                    {/* User Avatar */}
                    {isUser && (
                      <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 border border-indigo-500 shadow-lg shadow-indigo-600/20">
                        <span className="text-xs font-semibold">ME</span>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Typing Indicator */}
          {isLoading && (
            <div className="max-w-3xl mx-auto flex gap-3.5 justify-start">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
                <span className="text-xs font-bold">{currentPersonality.emoji}</span>
              </div>
              <div className="flex flex-col items-start space-y-1 max-w-[85%]">
                <div className="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none flex items-center gap-2 backdrop-blur-xl">
                  <span className="text-xs text-slate-400">Gemini is searching & formulating...</span>
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Floating Scroll to Bottom button */}
        <AnimatePresence>
          {showScrollDown && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={scrollToBottom}
              className="absolute bottom-4 right-4 bg-white/10 backdrop-blur-lg hover:bg-white/25 text-white border border-white/10 p-2.5 rounded-full shadow-lg hover:shadow-xl transition cursor-pointer z-10 flex items-center justify-center"
              title="Scroll to bottom"
            >
              <ArrowDown className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>
        </div>

        {/* Right Side: Memory Vault Panel */}
        <AnimatePresence>
          {showMemoryVault && (
            <motion.aside
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 300 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute inset-y-0 right-0 w-full sm:w-[420px] md:relative md:w-[400px] bg-slate-950/95 md:bg-slate-950/40 backdrop-blur-3xl border-l border-white/10 flex flex-col z-30 shadow-2xl overflow-hidden"
            >
              {/* Sidebar Header */}
              <div className="p-4 border-b border-white/10 flex items-center justify-between bg-indigo-950/10 shrink-0">
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-indigo-400" />
                  <div>
                    <h3 className="font-semibold text-sm text-white">Semantic Memory Vault</h3>
                    <p className="text-[11px] text-slate-400">Vector database persistence</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={fetchMemories}
                    title="Reload memories"
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4 animate-hover" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMemoryVault(false)}
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Sidebar Inner Scrollable Container */}
              <div className="flex-1 overflow-y-auto p-4 space-y-5" style={{ scrollbarWidth: "thin" }}>
                
                {/* Manual Add Memory Form */}
                <form onSubmit={handleAddManualMemory} className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Inject Custom Fact (Memory)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualMemoryText}
                      onChange={(e) => setManualMemoryText(e.target.value)}
                      placeholder="e.g. My sibling's birthday is October 14th"
                      className="flex-1 bg-white/5 border border-white/10 hover:border-white/20 focus:border-indigo-500 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none transition placeholder-slate-500"
                    />
                    <button
                      type="submit"
                      disabled={isAddingMemory || manualMemoryText.trim().length < 5}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white p-1.5 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center shrink-0 shadow-lg shadow-indigo-600/20 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Min 5 characters. This fact will be embedded and semantically recalled automatically when relevant.
                  </p>
                </form>

                <hr className="border-white/10" />

                {/* Semantic Match Search */}
                <form onSubmit={handleSearchMemories} className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Test Semantic Vector Search
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={memorySearchQuery}
                      onChange={(e) => {
                        setMemorySearchQuery(e.target.value);
                        if (!e.target.value.trim()) setMemorySearchResults(null);
                      }}
                      placeholder="Type a query to search matching indices..."
                      className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:border-indigo-500 rounded-lg pl-3 pr-8 py-1.5 text-xs text-white focus:outline-none transition placeholder-slate-500"
                    />
                    <button
                      type="submit"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                    >
                      <Search className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {memorySearchResults && (
                    <div className="flex items-center justify-between text-[10px] pt-1">
                      <span className="text-indigo-300 font-medium">Found {memorySearchResults.length} matches</span>
                      <button 
                        type="button" 
                        onClick={() => { setMemorySearchQuery(""); setMemorySearchResults(null); }}
                        className="text-slate-400 hover:text-white hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  )}
                </form>

                {/* Memory Entries List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      {memorySearchResults ? "Search Results" : `Saved Memories (${allMemories.length})`}
                    </label>
                    {allMemories.length > 0 && !memorySearchResults && (
                      <button
                        type="button"
                        onClick={handleClearAllMemories}
                        className="text-[10px] text-red-400 hover:text-red-300 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Clear All
                      </button>
                    )}
                  </div>

                  {isMemoriesLoading ? (
                    <div className="py-8 text-center text-xs text-slate-400 space-y-2">
                      <RefreshCw className="w-4 h-4 animate-spin mx-auto text-indigo-400" />
                      <span>Loading vector index files...</span>
                    </div>
                  ) : (memorySearchResults || allMemories).length === 0 ? (
                    <div className="bg-white/5 border border-dashed border-white/10 rounded-xl p-6 text-center text-slate-400 space-y-1">
                      <Database className="w-8 h-8 mx-auto text-slate-600 mb-1" />
                      <p className="text-xs font-semibold text-slate-300">
                        {memorySearchResults ? "No semantic matches found" : "No memories saved yet"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {memorySearchResults 
                          ? "Try a different search phrasing or keyword" 
                          : "Start chatting! Key facts are automatically vectorized and retained across turns."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1" style={{ scrollbarWidth: "thin" }}>
                      {(memorySearchResults || allMemories).map((mem) => {
                        const isSearchMatch = 'similarity' in mem;
                        return (
                          <div 
                            key={mem.id} 
                            className="bg-white/5 border border-white/5 hover:border-white/10 rounded-xl p-3 space-y-2 shadow-sm relative group transition"
                          >
                            <button
                              type="button"
                              onClick={() => handleDeleteMemory(mem.id)}
                              title="Delete memory"
                              className="absolute top-2.5 right-2.5 text-slate-500 hover:text-red-400 p-1 rounded hover:bg-white/5 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <p className="text-xs text-slate-200 leading-relaxed pr-6 font-sans">
                              "{mem.text}"
                            </p>
                            <div className="flex items-center justify-between text-[9px] text-slate-400 font-mono pt-1 border-t border-white/5">
                              <span className="capitalize">Source: {mem.source}</span>
                              {isSearchMatch ? (
                                <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded-full font-semibold">
                                  {((mem as any).similarity * 100).toFixed(0)}% Match
                                </span>
                              ) : (
                                <span>{mem.timestamp.split(",")[0]}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* General Workspace Info Banner */}
                <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-3.5 text-[11px] text-slate-400 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-indigo-300">
                    <Info className="w-3.5 h-3.5" />
                    <span>How it works:</span>
                  </div>
                  <p className="leading-relaxed">
                    Every message is semantically vectorized using <code className="bg-indigo-500/10 text-indigo-200 px-1 py-0.2 rounded font-mono">gemini-embedding-2-preview</code>. When you ask a question, we query the local index for highly matching contextual records (Match &gt; 40%) and append them to the bot's system instructions automatically.
                  </p>
                </div>

              </div>
            </motion.aside>
          )}
        </AnimatePresence>

      </main>

      {/* Footer Controls & Chat Input Area */}
      <footer className="bg-slate-950/40 backdrop-blur-xl border-t border-white/10 p-4 space-y-3 shadow-2xl">
        
        {/* Toggleable tools and file uploads indicator */}
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          {/* Google Search Grounding toggle */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setEnableSearch(prev => !prev)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                enableSearch ? "bg-indigo-600" : "bg-white/10 border border-white/10"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  enableSearch ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
            <div className="flex items-center gap-1 text-xs text-slate-300">
              <Search className={`w-3.5 h-3.5 ${enableSearch ? "text-indigo-400 animate-pulse" : "text-slate-500"}`} />
              <span className={`font-semibold ${enableSearch ? "text-indigo-300" : "text-slate-400"}`}>
                Google Search Grounding (Live info)
              </span>
            </div>
          </div>

          {/* Drag and Drop instructions or drag active indicator */}
          <div className="text-[11px] text-slate-400 italic">
            {attachedImage ? (
              <span className="text-indigo-300 font-semibold flex items-center gap-1">
                <Image className="w-3 h-3" /> Image "{attachedImage.name.substring(0, 15)}..." ready
              </span>
            ) : (
              <span>Supports pasting or drag-and-drop of images</span>
            )}
          </div>
        </div>

        {/* Input Form Wrapper */}
        <div className="max-w-3xl mx-auto relative">
          
          {/* Image Upload Preview bar above input */}
          <AnimatePresence>
            {attachedImage && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-white/5 border border-white/10 border-b-0 rounded-t-xl p-2.5 flex items-center justify-between gap-3 backdrop-blur-md"
              >
                <div className="flex items-center gap-2">
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-white/10">
                    <img 
                      src={attachedImage.base64} 
                      alt="Attachment Preview" 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-200 truncate max-w-[180px] sm:max-w-xs">
                      {attachedImage.name}
                    </p>
                    <p className="text-[10px] text-indigo-300 uppercase tracking-widest font-mono">
                      Ready to process
                    </p>
                  </div>
                </div>
                <button
                  onClick={removeAttachedImage}
                  className="bg-white/10 hover:bg-white/20 text-slate-300 p-1.5 rounded-full transition cursor-pointer"
                  title="Remove image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Chat text box & triggers */}
          <div className={`flex items-end gap-2 bg-white/5 border border-white/10 rounded-xl p-1.5 transition-all focus-within:ring-2 focus-within:ring-indigo-500/50 focus-within:border-indigo-500/50 focus-within:bg-white/10 ${
            attachedImage ? "rounded-t-none" : ""
          }`}>
            {/* Hidden Input File tag */}
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            {/* Click to upload button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg shrink-0 transition cursor-pointer shadow-xs"
              title="Attach image (multimodal conversation)"
            >
              <Image className="w-4 h-4" />
            </button>

            {/* Textarea Input */}
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder={
                attachedImage 
                  ? "Describe the image or ask questions..." 
                  : `Message Gemini chatbot as ${currentPersonality.name}...`
              }
              rows={1}
              className="flex-1 max-h-36 min-h-[38px] bg-transparent text-white placeholder-slate-400 text-sm py-2 px-1 focus:outline-none resize-none leading-relaxed"
              style={{ height: "auto" }}
            />

            {/* Send Button */}
            <button
              onClick={() => handleSendMessage()}
              disabled={(!input.trim() && !attachedImage) || isLoading}
              className={`p-2.5 rounded-lg text-white font-medium shrink-0 transition-all flex items-center justify-center cursor-pointer shadow-sm ${
                (input.trim() || attachedImage) && !isLoading
                  ? "bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-500/25 active:scale-95"
                  : "bg-white/5 border border-white/5 text-slate-500 cursor-not-allowed opacity-50"
              }`}
              title="Send Message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
