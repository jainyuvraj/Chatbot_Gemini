# 🤖 Gemini Multi-Model AI Chatbot

A powerful, full-stack AI Chatbot application featuring multi-provider model selection (Google Gemini, Anthropic Claude, OpenAI GPT), persistent RAG memory using Supabase `pgvector`, Google Web Search grounding, multimodal image analysis, speech controls, and Google OAuth 2.0 authentication.

---

## ✨ Features

- 🤖 **Multi-Provider AI Engine**:
  - **Google Gemini**: Gemini 2.5 Flash, Gemini 2.0 Flash, Gemini 2.0 Flash Lite, Gemini 2.5 Pro
  - **Anthropic Claude**: Claude 3.5 Haiku, Claude 3.5 Sonnet, Claude Opus 4.5
  - **OpenAI GPT**: GPT-4o, GPT-4o Mini
- 🧠 **Memory Vault (RAG Architecture)**:
  - Vector similarity search using Supabase `pgvector` with HNSW indexing and 768-dimensional Gemini embeddings.
  - Automatic and manual memory storage for hyper-personalized, context-aware conversations across sessions.
  - Smart chat context window balancing recent conversation turns with semantically relevant past messages.
- 🌐 **Real-time Google Search Grounding**: Toggle web grounding to fetch up-to-date real-time search queries, results, and citations directly in chat responses.
- 🎭 **Custom Personality Presets**: Instantly switch bot behavior between *General Assistant*, *Software Developer*, *Socratic Teacher*, and *Creative Storyteller*.
- 🎙️ **Multimodal & Audio Features**:
  - **Vision Input**: Attach images for vision analysis and reasoning.
  - **Voice Typing**: Web Speech API integration for direct voice-to-text input.
  - **Text-to-Speech (TTS)**: Built-in audio playback for model responses.
- 🔒 **Google OAuth 2.0 & Session Auth**: Secure user authentication via Google OAuth powered by Passport.js and `connect-pg-simple` session storage in Supabase.
- 💬 **Conversation Management & Export**:
  - Persistent chat history sidebar (create, rename, delete sessions).
  - Quick-start prompt suggestions.
  - Export chat transcripts to JSON or Plain Text files.
- ⚡ **Modern Glassmorphism UI**: Built with React 19, Tailwind CSS v4, Lucide React icons, and smooth Framer Motion animations.

---

## 🛠️ Tech Stack

### **Frontend**
- **Framework**: React 19 + Vite 6
- **Language**: TypeScript 5.8
- **Styling**: Tailwind CSS v4 + Framer Motion
- **Markdown & Icons**: `react-markdown`, `lucide-react`

### **Backend & Database**
- **Server**: Express.js + `tsx` (Dev Watcher)
- **Authentication**: Passport.js (Google OAuth 2.0) + Express Session
- **Database**: Supabase PostgreSQL + `pgvector` extension
- **AI SDKs**: `@google/genai`, `@anthropic-ai/sdk`, `openai`

---

## 📁 Project Structure

```
├── server/
│   ├── auth.ts            # Passport.js Google OAuth & session configuration
│   ├── chats.ts           # Chat session & message CRUD endpoints
│   ├── context.ts         # RAG context builder combining recent + vector search
│   ├── db.ts              # Supabase admin client initialization
│   ├── memories.ts        # Memory Vault vector search & embedding utilities
│   ├── providers.ts       # Unified adapter for Gemini, Claude, and OpenAI
│   ├── schema.sql         # Base database schema & pgvector tables
│   └── migration_001.sql  # Message embedding column & search_chat_messages RPC
├── src/
│   ├── components/
│   │   ├── chat/          # Chat UI (ChatInput, MemoryVault, ModelSelector, etc.)
│   │   └── ui/            # Reusable UI components (Button, ToggleSwitch, Badge)
│   ├── utils/             # Helper utilities (speech, export, error handling)
│   ├── App.tsx            # Main application layout and state management
│   ├── types.ts           # TypeScript models, configurations, and presets
│   └── main.tsx           # React DOM root entry point
├── server.ts              # Express application server & Vite dev integration
├── vite.config.ts         # Vite build configuration
└── package.json           # Dependencies and scripts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18.x or higher
- **npm** v9.x or higher
- **Google Gemini API Key** ([Get key from Google AI Studio](https://aistudio.google.com/))
- **Supabase Project** ([Create a free project](https://supabase.com/))
- **Google OAuth Credentials** ([Google Cloud Console](https://console.cloud.google.com/))

---

### 1. Environment Setup

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Configure your `.env` variables:

```env
# ── Gemini AI (Required) ──────────────────────────────────
GEMINI_API_KEY="your-gemini-api-key"

# ── App URL ───────────────────────────────────────────────
APP_URL="http://localhost:3000"

# ── Supabase Database & Auth ──────────────────────────────
SUPABASE_URL="https://your-project-id.supabase.co"
SUPABASE_ANON_KEY="your-anon-public-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-secret-key"
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.your-project-id.supabase.co:5432/postgres"

# ── Google OAuth ──────────────────────────────────────────
GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# ── Session Secret ────────────────────────────────────────
SESSION_SECRET="your-random-secret-key"

# ── Optional Additional AI Providers ──────────────────────
# ANTHROPIC_API_KEY="your-anthropic-api-key"
# OPENAI_API_KEY="your-openai-api-key"
```

---

### 2. Database Initialization

Execute the SQL scripts in your **Supabase SQL Editor** (`Database -> SQL Editor`):

1. Run [server/schema.sql](file:///c:/Users/Jainy/antigravity/Gemini-Chatbot-2026-07-13-0ca7c/server/schema.sql): Sets up `users`, `chats`, `messages`, `memories`, vector extensions (`pgvector`), and the `search_memories` RPC function.
2. Run [server/migration_001.sql](file:///c:/Users/Jainy/antigravity/Gemini-Chatbot-2026-07-13-0ca7c/server/migration_001.sql): Adds vector embedding support for chat history and the `search_chat_messages` RPC function.

---

### 3. Installation & Local Development

Install project dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📜 Available Scripts

- `npm run dev`: Launches Express server with hot-reloading Vite middleware.
- `npm run build`: Bundles frontend with Vite and server with `esbuild` to `dist/`.
- `npm start`: Runs the compiled production server (`dist/server.cjs`).
- `npm run lint`: Performs TypeScript type checking without emitting files.
- `npm run clean`: Removes build output artifacts (`dist`).

---

## 🛡️ License

MIT License. Feel free to customize and expand!