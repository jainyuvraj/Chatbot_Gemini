import { GoogleGenAI } from "@google/genai";
import { supabaseAdmin } from "./db.js";

// ─── Embedding ───────────────────────────────────────────────────────────────

// Calls Gemini's embedding model to convert text → a vector of numbers
export async function getEmbedding(text: string, ai: GoogleGenAI): Promise<number[] | null> {
  try {
    const sanitized = text.replace(/\s+/g, " ").trim();
    if (!sanitized) return null;

    const res = await ai.models.embedContent({
      model: "gemini-embedding-2-preview",
      contents: sanitized,
      config: {
        outputDimensionality: 768,  // truncate from 3072 → 768 to stay under pgvector's index limit
      },
    }) as any;

    if (res.embedding?.values) return res.embedding.values;
    if (res.embeddings?.[0]?.values) return res.embeddings[0].values;
    return null;
  } catch (error) {
    console.error("Embedding generation failed:", error);
    return null;
  }
}

// ─── Search ──────────────────────────────────────────────────────────────────

// Searches the user's memories using pgvector cosine similarity
// Returns top `limit` memories with similarity >= threshold
// This replaces the old manual cosine math — Supabase/pgvector handles it natively
export async function searchMemories(
  userId: string,
  queryEmbedding: number[],
  threshold = 0.40,
  limit = 3
): Promise<{ id: string; text: string; similarity: number; source: string; created_at: string }[]> {
  try {
    // pgvector operator: <=> = cosine distance (0 = identical, 2 = opposite)
    // similarity = 1 - cosine_distance
    const embeddingStr = `[${queryEmbedding.join(",")}]`;

    const { data, error } = await supabaseAdmin.rpc("search_memories", {
      p_user_id: userId,
      p_embedding: embeddingStr,
      p_threshold: 1 - threshold, // convert similarity threshold to distance threshold
      p_limit: limit,
    });

    if (error) {
      console.error("pgvector search error:", error);
      return [];
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      text: row.text,
      similarity: 1 - row.distance, // convert distance back to similarity
      source: row.source,
      created_at: row.created_at,
    }));
  } catch (err) {
    console.error("searchMemories failed:", err);
    return [];
  }
}

// ─── Add Memory ──────────────────────────────────────────────────────────────

export async function addMemory(
  userId: string,
  text: string,
  source: "user" | "assistant" | "manual",
  ai: GoogleGenAI,
  existingEmbedding?: number[]
): Promise<boolean> {
  const trimmed = text.trim();
  if (trimmed.length < 5) return false;

  const embedding = existingEmbedding ?? await getEmbedding(trimmed, ai);
  if (!embedding) return false;

  // Check for near-duplicates first (similarity > 0.95)
  const existing = await searchMemories(userId, embedding, 0.95, 1);
  if (existing.length > 0) return true; // already exists, skip

  const embeddingStr = `[${embedding.join(",")}]`;

  const { error } = await supabaseAdmin.from("memories").insert({
    user_id: userId,
    text: trimmed,
    embedding: embeddingStr,
    source,
  });

  if (error) {
    console.error("addMemory insert error:", error);
    return false;
  }
  return true;
}

// ─── List Memories ───────────────────────────────────────────────────────────

export async function getMemoriesForUser(
  userId: string
): Promise<{ id: string; text: string; source: string; created_at: string }[]> {
  const { data, error } = await supabaseAdmin
    .from("memories")
    .select("id, text, source, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) return [];
  return data || [];
}

// ─── Delete Memory ───────────────────────────────────────────────────────────

export async function deleteMemory(userId: string, memoryId: string): Promise<boolean> {
  const { error } = await supabaseAdmin
    .from("memories")
    .delete()
    .eq("id", memoryId)
    .eq("user_id", userId); // ownership check — can only delete your own memories

  return !error;
}

// ─── Clear All Memories ──────────────────────────────────────────────────────

export async function clearAllMemories(userId: string): Promise<void> {
  await supabaseAdmin.from("memories").delete().eq("user_id", userId);
}
