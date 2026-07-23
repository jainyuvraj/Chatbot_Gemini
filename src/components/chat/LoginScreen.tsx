import React from "react";
import { Sparkles } from "lucide-react";
import { motion } from "motion/react";

export const LoginScreen: React.FC = () => {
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
};
