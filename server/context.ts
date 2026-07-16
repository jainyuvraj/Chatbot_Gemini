import { supabaseAdmin } from "./db.js";

export interface ContextMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

// ─── Search within a chat ────────────────────────────────────────────────────

// Uses pgvector cosine search to find past messages in the SAME chat
// that are semantically similar to the user's current message.
// Excludes recently fetched message IDs to avoid duplicates.
export async function searchChatMessages(
  chatId: string,
  queryEmbedding: number[],
  limit = 5,
  excludeIds: string[] = []
): Promise<ContextMessage[]> {
  try {
    const embeddingStr = `[${queryEmbedding.join(",")}]`;

    const { data, error } = await supabaseAdmin.rpc("search_chat_messages", {
      p_chat_id: chatId,
      p_embedding: embeddingStr,
      p_limit: limit,
      p_exclude_ids: excludeIds,
    });

    if (error) {
      console.error("search_chat_messages RPC error:", error);
      return [];
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      role: row.role as "user" | "assistant",
      content: row.content,
      created_at: row.created_at,
    }));
  } catch (err) {
    console.error("searchChatMessages failed:", err);
    return [];
  }
}

// ─── Build smart context ─────────────────────────────────────────────────────

// Instead of passing ALL messages to Gemini, we build a smart context:
//   1. Always include the last `recentCount` messages (for conversational flow)
//   2. If there are older messages, vector-search for the `similarCount` most
//      semantically relevant ones and prepend them
//
// Example: 200-message chat → only ~11 messages sent to Gemini
//   [similar_1, similar_2, similar_3, similar_4, similar_5]  ← relevant history
//   [recent_1, recent_2, recent_3, recent_4, recent_5, recent_6] ← recent flow
export async function buildChatContext(
  recentMessages: ContextMessage[],  // already fetched last N messages
  userEmbedding: number[] | null,
  chatId: string,
  hasOlderMessages: boolean,
  similarCount = 5
): Promise<ContextMessage[]> {
  // If no embedding or no older messages to search, just use recent ones
  if (!userEmbedding || !hasOlderMessages) {
    return recentMessages;
  }

  const recentIds = recentMessages.map((m) => m.id);

  // Vector search for semantically similar OLD messages (not in recentIds)
  const similarOld = await searchChatMessages(chatId, userEmbedding, similarCount, recentIds);

  if (similarOld.length === 0) {
    return recentMessages;
  }

  // Merge: sort everything chronologically so Gemini sees a coherent timeline
  const merged = [...similarOld, ...recentMessages].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  // Deduplicate by id (safety net)
  const seen = new Set<string>();
  return merged.filter((m) => {
    if (seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
}
