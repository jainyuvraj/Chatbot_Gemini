import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";

export interface MemoryEntry {
  id: string;
  text: string;
  embedding: number[];
  timestamp: string;
  source: "user" | "assistant" | "manual";
}

const MEMORIES_FILE = path.join(process.cwd(), "memories.json");

// Local cache
let memoriesCache: MemoryEntry[] = [];

// Helper to format ISO strings to a human-readable local-like date
function getFormattedTimestamp(): string {
  const date = new Date();
  return date.toLocaleString();
}

// Load memories from file
export function loadMemories(): MemoryEntry[] {
  try {
    if (fs.existsSync(MEMORIES_FILE)) {
      const data = fs.readFileSync(MEMORIES_FILE, "utf-8");
      memoriesCache = JSON.parse(data);
    } else {
      memoriesCache = [];
    }
  } catch (error) {
    console.error("Failed to load memories from file:", error);
    memoriesCache = [];
  }
  return memoriesCache;
}

// Save memories to file
export function saveMemories(memories: MemoryEntry[]): boolean {
  try {
    memoriesCache = memories;
    fs.writeFileSync(MEMORIES_FILE, JSON.stringify(memories, null, 2), "utf-8");
    return true;
  } catch (error) {
    console.error("Failed to save memories to file:", error);
    return false;
  }
}

// Generate embedding for a text
export async function getEmbedding(text: string, ai: GoogleGenAI): Promise<number[] | null> {
  try {
    // We clean/sanitize the text slightly
    const sanitized = text.replace(/\s+/g, " ").trim();
    if (!sanitized) return null;

    const res = await ai.models.embedContent({
      model: "gemini-embedding-2-preview",
      contents: sanitized,
    }) as any;

    if (res.embedding && res.embedding.values) {
      return res.embedding.values;
    }
    // Fallback if embeddings array returned
    if (res.embeddings && res.embeddings[0] && res.embeddings[0].values) {
      return res.embeddings[0].values;
    }
    return null;
  } catch (error) {
    console.error("Embedding generation failed:", error);
    return null;
  }
}

// Cosine similarity between two vectors
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Search for similar memories
export interface MemorySearchResult {
  id: string;
  text: string;
  similarity: number;
  timestamp: string;
  source: "user" | "assistant" | "manual";
}

export function searchMemories(queryEmbedding: number[], threshold = 0.35, limit = 5): MemorySearchResult[] {
  const currentMemories = loadMemories();
  const scored = currentMemories
    .map((mem) => {
      const similarity = cosineSimilarity(queryEmbedding, mem.embedding);
      return {
        id: mem.id,
        text: mem.text,
        similarity,
        timestamp: mem.timestamp,
        source: mem.source,
      };
    })
    // Filter out very low similarities and exact duplicates of the query if score is 1.0 on identical items
    .filter((mem) => mem.similarity >= threshold)
    .sort((a, b) => b.similarity - a.similarity);

  return scored.slice(0, limit);
}

// Add a memory
export async function addMemory(
  text: string,
  source: "user" | "assistant" | "manual",
  ai: GoogleGenAI
): Promise<MemoryEntry | null> {
  const trimmed = text.trim();
  // Don't save very short or empty messages
  if (trimmed.length < 5) return null;

  const embedding = await getEmbedding(trimmed, ai);
  if (!embedding) return null;

  const currentMemories = loadMemories();
  
  // Check if a highly similar memory already exists to prevent duplicate clutter
  const duplicateMatch = currentMemories.find((mem) => {
    const similarity = cosineSimilarity(embedding, mem.embedding);
    return similarity > 0.95; // virtually identical
  });

  if (duplicateMatch) {
    return duplicateMatch;
  }

  const newMemory: MemoryEntry = {
    id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    text: trimmed,
    embedding,
    timestamp: getFormattedTimestamp(),
    source,
  };

  currentMemories.push(newMemory);
  saveMemories(currentMemories);
  return newMemory;
}

// Delete a specific memory
export function deleteMemory(id: string): boolean {
  const currentMemories = loadMemories();
  const filtered = currentMemories.filter((mem) => mem.id !== id);
  if (filtered.length === currentMemories.length) return false;
  saveMemories(filtered);
  return true;
}

// Clear all memories
export function clearAllMemories(): void {
  saveMemories([]);
}
