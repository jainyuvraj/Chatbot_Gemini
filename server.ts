import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import {
  loadMemories,
  saveMemories,
  getEmbedding,
  searchMemories,
  addMemory,
  deleteMemory,
  clearAllMemories
} from "./server/memories.js";

// Load environment variables
dotenv.config();

// Initialize the Gemini SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize memories from file on boot
  loadMemories();

  // Increase payload limit to support optional base64 image uploads
  app.use(express.json({ limit: "15mb" }));

  // API Route: Check system health and API key presence
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      hasApiKey: !!process.env.GEMINI_API_KEY,
    });
  });

  // API Route: Chat with Gemini 3.5 Flash
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history, systemInstruction, enableSearch, attachedImage } = req.body;

      if (!message && !attachedImage) {
        return res.status(400).json({ error: "Message or image is required" });
      }

      // Check if API key is configured
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server. Please add it via the Secrets panel in AI Studio."
        });
      }

      // --- SEMANTIC MEMORY VECTOR RETRIEVAL ---
      let userEmbedding: number[] | null = null;
      let retrievedMemories: any[] = [];
      const trimmedMessage = (message || "").trim();

      if (trimmedMessage.length >= 4) {
        try {
          userEmbedding = await getEmbedding(trimmedMessage, ai);
          if (userEmbedding) {
            retrievedMemories = searchMemories(userEmbedding, 0.40, 3);
          }
        } catch (embErr) {
          console.error("Could not generate message embedding for search:", embErr);
        }
      }

      // Format conversation history for Gemini API:
      const formattedHistory = (history || []).map((msg: any) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }]
      }));

      // Construct current message parts
      const currentParts: any[] = [];

      // If there is an attached image, add the inlineData part
      if (attachedImage && attachedImage.base64 && attachedImage.mimeType) {
        const base64Data = attachedImage.base64.replace(/^data:image\/[a-z]+;base64,/, "");
        currentParts.push({
          inlineData: {
            mimeType: attachedImage.mimeType,
            data: base64Data
          }
        });
      }

      // Add user message text part
      currentParts.push({ text: message || "Analyze this image." });

      // Build the final contents array
      const contents = [
        ...formattedHistory,
        {
          role: "user",
          parts: currentParts
        }
      ];

      // Prepare tools configuration (enable Google Search Grounding if requested)
      const tools = enableSearch ? [{ googleSearch: {} }] : [];

      // Combine default instructions with retrieved semantic memory context
      let finalSystemInstruction = systemInstruction || "You are a helpful, conversational, and friendly AI assistant.";
      if (retrievedMemories.length > 0) {
        const memoryList = retrievedMemories
          .map((m, idx) => `[Recall #${idx + 1} (${m.source}, Match: ${(m.similarity * 100).toFixed(0)}%)]: ${m.text}`)
          .join("\n");
        finalSystemInstruction += `\n\n=== RETRIEVED SEMANTIC MEMORIES FROM PREVIOUS CHATS ===\n${memoryList}\n=======================================================\nIntegrate these memories seamlessly if they are relevant to the user's message. Do not reference raw IDs or system-specific labels. Just write with this continuous personal knowledge.`;
      }

      // Call the Gemini 3.5 Flash model
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction: finalSystemInstruction,
          tools,
        },
      });

      // Extract generated text
      const text = response.text || "I am sorry, I couldn't generate a response.";

      // Extract grounding metadata for display in the UI
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata || null;

      // --- BACKGROUND SEMANTIC MEMORIZATION ---
      if (text) {
        // Log user and model messages to vector memory asynchronously
        (async () => {
          try {
            // Save user message memory
            if (trimmedMessage.length >= 5 && userEmbedding) {
              const currentMemories = loadMemories();
              const isDuplicate = currentMemories.some((mem) => {
                let dotProduct = 0;
                let normA = 0;
                let normB = 0;
                for (let i = 0; i < userEmbedding!.length; i++) {
                  dotProduct += userEmbedding![i] * mem.embedding[i];
                  normA += userEmbedding![i] * userEmbedding![i];
                  normB += mem.embedding[i] * mem.embedding[i];
                }
                if (normA === 0 || normB === 0) return false;
                const sim = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
                return sim > 0.95;
              });

              if (!isDuplicate) {
                const newMem = {
                  id: `mem_${Date.now()}_u${Math.random().toString(36).substring(2, 5)}`,
                  text: trimmedMessage,
                  embedding: userEmbedding,
                  timestamp: new Date().toLocaleString(),
                  source: "user" as const,
                };
                currentMemories.push(newMem);
                saveMemories(currentMemories);
              }
            }

            // Save assistant message memory (generate embedding asynchronously)
            const cleanText = text.replace(/[*#`_\-]/g, "").trim(); // strip heavy markdown for clean embedding
            if (cleanText.length >= 10) {
              await addMemory(cleanText, "assistant", ai);
            }
          } catch (bgError) {
            console.error("Background memory logging failed:", bgError);
          }
        })();
      }

      res.json({
        text,
        groundingMetadata,
        retrievedMemories: retrievedMemories.map(m => ({
          id: m.id,
          text: m.text,
          similarity: m.similarity,
          timestamp: m.timestamp,
          source: m.source
        }))
      });

    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({
        error: error.message || "An unexpected error occurred while communicating with Gemini API."
      });
    }
  });

  // API Route: Get all memories (excluding raw embedding vectors)
  app.get("/api/memories", (req, res) => {
    try {
      const allMemories = loadMemories();
      const sanitized = allMemories.map(m => ({
        id: m.id,
        text: m.text,
        timestamp: m.timestamp,
        source: m.source
      }));
      res.json(sanitized);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Add a memory manually
  app.post("/api/memories/add", async (req, res) => {
    try {
      const { text } = req.body;
      if (!text || text.trim().length < 5) {
        return res.status(400).json({ error: "Memory text must be at least 5 characters long." });
      }

      const created = await addMemory(text, "manual", ai);
      if (!created) {
        return res.status(500).json({ error: "Failed to create semantic memory. Please verify your GEMINI_API_KEY." });
      }

      res.json({
        id: created.id,
        text: created.text,
        timestamp: created.timestamp,
        source: created.source
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Delete a specific memory
  app.delete("/api/memories/:id", (req, res) => {
    try {
      const { id } = req.params;
      const success = deleteMemory(id);
      if (!success) {
        return res.status(404).json({ error: "Memory not found." });
      }
      res.json({ success: true, message: "Memory deleted successfully." });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Clear all memories
  app.delete("/api/memories", (req, res) => {
    try {
      clearAllMemories();
      res.json({ success: true, message: "All memories cleared successfully." });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Perform manual semantic search
  app.post("/api/memories/search", async (req, res) => {
    try {
      const { query } = req.body;
      if (!query || query.trim().length < 2) {
        return res.status(400).json({ error: "Search query must be at least 2 characters long." });
      }

      const embedding = await getEmbedding(query, ai);
      if (!embedding) {
        return res.status(500).json({ error: "Failed to generate embedding for the search query." });
      }

      const results = searchMemories(embedding, 0.15, 10);
      res.json(results);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
