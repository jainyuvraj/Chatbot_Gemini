import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import passport from "passport";

import {
  createSessionMiddleware,
  configurePassport,
  authRouter,
  requireAuth,
} from "./server/auth.js";
import { chatsRouter } from "./server/chats.js";
import { supabaseAdmin } from "./server/db.js";
import {
  getEmbedding,
  searchMemories,
  addMemory,
  getMemoriesForUser,
  deleteMemory,
  clearAllMemories,
} from "./server/memories.js";
import { buildChatContext } from "./server/context.js";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // ── Middleware ────────────────────────────────────────────────────────────

  app.use(express.json({ limit: "15mb" }));

  // Session middleware (stores sessions in Supabase `session` table)
  app.use(createSessionMiddleware());

  // Passport: initialize and restore session
  configurePassport();
  app.use(passport.initialize());
  app.use(passport.session());

  // ── Auth Routes (public — no requireAuth) ─────────────────────────────────
  app.use("/api/auth", authRouter);

  // ── Health Check (public) ──────────────────────────────────────────────────
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      hasApiKey: !!process.env.GEMINI_API_KEY,
      hasSupabase: !!process.env.SUPABASE_URL,
    });
  });

  // ── Protected Routes (require login) ──────────────────────────────────────

  // Chat CRUD (sidebar list, new chat, delete chat, load messages)
  app.use("/api/chats", chatsRouter);

  // ── POST /api/chat — Main chat endpoint ───────────────────────────────────
  app.post("/api/chat", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user.id;

      const {
        message,
        chatId,
        systemInstruction,
        enableSearch,
        attachedImage,
        globalMemory, // boolean toggle from frontend
      } = req.body;

      if (!message && !attachedImage) {
        return res.status(400).json({ error: "Message or image is required" });
      }
      if (!chatId) {
        return res.status(400).json({ error: "chatId is required" });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
      }

      // ── Load only the LAST 6 messages for recent context ─────────────────
      // We don't load the full history anymore — pgvector handles the rest.
      const { data: recentMsgs, error: historyError } = await supabaseAdmin
        .from("messages")
        .select("id, role, content, created_at")
        .eq("chat_id", chatId)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(6);

      if (historyError) {
        return res.status(500).json({ error: "Failed to load chat history." });
      }

      // Reverse to chronological order (DB returns newest-first with DESC)
      const recentMessages = (recentMsgs || []).reverse();

      // Check if there are older messages beyond these 6 (for vector search)
      const { count: totalCount } = await supabaseAdmin
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("chat_id", chatId)
        .eq("user_id", userId);

      const hasOlderMessages = (totalCount ?? 0) > 6;
      const isFirstMessage = (totalCount ?? 0) === 0;

      // ── Always embed the user message (needed for RAG context + optionally memories) ──
      const trimmedMessage = (message || "").trim();
      let userEmbedding: number[] | null = null;

      if (trimmedMessage.length >= 4) {
        try {
          userEmbedding = await getEmbedding(trimmedMessage, ai);
        } catch (embErr) {
          console.error("Embedding failed:", embErr);
        }
      }

      // ── RAG: Build smart context (recent + semantically similar old messages) ──
      // If chat has > 6 messages, pgvector finds the relevant ones from history.
      // A 500-message chat still only sends ~11 messages to Gemini.
      const contextMessages = await buildChatContext(
        recentMessages as any,
        userEmbedding,
        chatId,
        hasOlderMessages
      );

      // ── Global memory retrieval (only when toggle is ON) ─────────────────
      let retrievedMemories: any[] = [];
      if (globalMemory && userEmbedding) {
        try {
          retrievedMemories = await searchMemories(userId, userEmbedding, 0.40, 3);
        } catch (embErr) {
          console.error("Memory search failed:", embErr);
        }
      }

      // ── Format context messages for Gemini API ───────────────────────────
      const formattedHistory = contextMessages.map((msg: any) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      }));

      console.log(
        `📚 Context: ${contextMessages.length} messages sent to Gemini` +
        ` (${recentMessages.length} recent + ${contextMessages.length - recentMessages.length} similar old` +
        ` out of ${totalCount ?? 0} total)`
      );

      // ── Build current message parts ──────────────────────────────────────
      const currentParts: any[] = [];
      if (attachedImage?.base64 && attachedImage?.mimeType) {
        const base64Data = attachedImage.base64.replace(/^data:image\/[a-z]+;base64,/, "");
        currentParts.push({ inlineData: { mimeType: attachedImage.mimeType, data: base64Data } });
      }
      currentParts.push({ text: message || "Analyze this image." });

      const contents = [
        ...formattedHistory,
        { role: "user", parts: currentParts },
      ];

      // ── Build system instruction (inject memories if toggle ON) ──────────
      let finalSystemInstruction =
        systemInstruction || "You are a helpful, conversational, and friendly AI assistant.";

      if (retrievedMemories.length > 0) {
        const memoryList = retrievedMemories
          .map(
            (m, idx) =>
              `[Recall #${idx + 1} (${m.source}, Match: ${(m.similarity * 100).toFixed(0)}%)]: ${m.text}`
          )
          .join("\n");
        finalSystemInstruction += `\n\n=== RETRIEVED SEMANTIC MEMORIES FROM PREVIOUS CHATS ===\n${memoryList}\n=======================================================\nIntegrate these memories seamlessly if they are relevant. Do not reference raw IDs or system labels.`;
      }

      // ── Call Gemini ───────────────────────────────────────────────────────
      const tools = enableSearch ? [{ googleSearch: {} }] : [];
      console.log(contents, "contents");
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: { systemInstruction: finalSystemInstruction, tools },
      });

      const text = response?.text || "I'm sorry, I couldn't generate a response.";
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata || null;

      // ── Save user + assistant messages to Supabase (with embeddings) ─────
      // Embeddings are saved so future messages can vector-search this history.
      const userEmbStr = userEmbedding ? `[${userEmbedding.join(",")}]` : null;

      await supabaseAdmin.from("messages").insert([
        {
          chat_id: chatId,
          user_id: userId,
          role: "user",
          content: trimmedMessage || "image",
          embedding: userEmbStr,       // save now (we already have it)
        },
        {
          chat_id: chatId,
          user_id: userId,
          role: "assistant",
          content: text,
          embedding: null,             // saved async below
        },
      ]);

      // ── Auto-title the chat from first message ────────────────────────────
      if (isFirstMessage && trimmedMessage) {
        const autoTitle = trimmedMessage.slice(0, 60) + (trimmedMessage.length > 60 ? "…" : "");
        await supabaseAdmin
          .from("chats")
          .update({ title: autoTitle })
          .eq("id", chatId)
          .eq("user_id", userId);
      }

      // ── Background: embed + save assistant message + save global memories ─
      if (text) {
        (async () => {
          try {
            // Embed assistant reply and update the row we just inserted
            const cleanText = text.replace(/[*#`_\-]/g, "").trim();
            if (cleanText.length >= 10) {
              const assistantEmbedding = await getEmbedding(cleanText, ai);
              if (assistantEmbedding) {
                const embStr = `[${assistantEmbedding.join(",")}]`;
                // Update the most recently inserted assistant message for this chat
                await supabaseAdmin
                  .from("messages")
                  .update({ embedding: embStr })
                  .eq("chat_id", chatId)
                  .eq("role", "assistant")
                  .is("embedding", null)
                  .order("created_at", { ascending: false })
                  .limit(1);

                // Also save to global memories if toggle is ON
                if (globalMemory) {
                  await addMemory(userId, cleanText, "assistant", ai, assistantEmbedding);
                }
              }
            }

            // Save user message to global memories if toggle is ON
            if (globalMemory && trimmedMessage.length >= 5 && userEmbedding) {
              await addMemory(userId, trimmedMessage, "user", ai, userEmbedding);
            }
          } catch (bgErr) {
            console.error("Background embedding/memory save failed:", bgErr);
          }
        })();
      }

      res.json({
        text,
        groundingMetadata,
        retrievedMemories: retrievedMemories.map((m) => ({
          id: m.id,
          text: m.text,
          similarity: m.similarity,
          source: m.source,
        })),
        autoTitle: isFirstMessage && trimmedMessage
          ? trimmedMessage.slice(0, 60) + (trimmedMessage.length > 60 ? "…" : "")
          : null,
        contextStats: {
          total: totalCount ?? 0,
          sent: contextMessages.length,
        },
      });
    } catch (error: any) {
      console.error("Chat API Error:", error);
      res.status(500).json({ error: error.message || "Unexpected error." });
    }
  });

  // ── Memory Vault Routes (protected, scoped to userId) ─────────────────────

  app.get("/api/memories", requireAuth, async (req, res) => {
    const user = req.user as any;
    const memories = await getMemoriesForUser(user.id);
    res.json(memories);
  });

  app.post("/api/memories/add", requireAuth, async (req, res) => {
    const user = req.user as any;
    const { text } = req.body;
    if (!text || text.trim().length < 5) {
      return res.status(400).json({ error: "Memory must be at least 5 characters." });
    }
    const ok = await addMemory(user.id, text, "manual", ai);
    if (!ok) return res.status(500).json({ error: "Failed to save memory." });
    res.json({ success: true });
  });

  app.delete("/api/memories/:id", requireAuth, async (req, res) => {
    const user = req.user as any;
    const ok = await deleteMemory(user.id, req.params.id);
    if (!ok) return res.status(404).json({ error: "Memory not found." });
    res.json({ success: true });
  });

  app.delete("/api/memories", requireAuth, async (req, res) => {
    const user = req.user as any;
    await clearAllMemories(user.id);
    res.json({ success: true });
  });

  // ── Vite Dev / Static Serving ─────────────────────────────────────────────

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🚀 Server running at http://localhost:${PORT}`);
    console.log(`   Auth: Google OAuth → /api/auth/google`);
  });
}

startServer();
