import { Router, Request, Response } from "express";
import { supabaseAdmin } from "./db.js";
import { requireAuth } from "./auth.js";

export const chatsRouter = Router();

// All chat routes require login
chatsRouter.use(requireAuth);

// ─── GET /api/chats ──────────────────────────────────────────────────────────
// Returns all chats for the logged-in user, ordered newest first
chatsRouter.get("/", async (req: Request, res: Response) => {
  const user = req.user as any;
  const { data, error } = await supabaseAdmin
    .from("chats")
    .select("id, title, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ─── POST /api/chats ─────────────────────────────────────────────────────────
// Creates a new chat, returns its id (React will then navigate into it)
chatsRouter.post("/", async (req: Request, res: Response) => {
  const user = req.user as any;
  const { title } = req.body;

  const { data, error } = await supabaseAdmin
    .from("chats")
    .insert({ user_id: user.id, title: title || "New Chat" })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ─── PATCH /api/chats/:chatId ────────────────────────────────────────────────
// Update chat title (auto-generated from first message)
chatsRouter.patch("/:chatId", async (req: Request, res: Response) => {
  const user = req.user as any;
  const { chatId } = req.params;
  const { title } = req.body;

  const { error } = await supabaseAdmin
    .from("chats")
    .update({ title })
    .eq("id", chatId)
    .eq("user_id", user.id); // ensure user owns this chat

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

// ─── DELETE /api/chats/:chatId ───────────────────────────────────────────────
// Deletes a chat and all its messages (cascade is set up in schema.sql)
chatsRouter.delete("/:chatId", async (req: Request, res: Response) => {
  const user = req.user as any;
  const { chatId } = req.params;

  const { error } = await supabaseAdmin
    .from("chats")
    .delete()
    .eq("id", chatId)
    .eq("user_id", user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

// ─── GET /api/chats/:chatId/messages ────────────────────────────────────────
// Returns all messages for a specific chat (used to restore chat history on load)
chatsRouter.get("/:chatId/messages", async (req: Request, res: Response) => {
  const user = req.user as any;
  const { chatId } = req.params;

  // First verify the user owns this chat
  const { data: chat, error: chatError } = await supabaseAdmin
    .from("chats")
    .select("id")
    .eq("id", chatId)
    .eq("user_id", user.id)
    .single();

  if (chatError || !chat) {
    return res.status(403).json({ error: "Chat not found or access denied." });
  }

  const { data, error } = await supabaseAdmin
    .from("messages")
    .select("id, role, content, created_at, model_used")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});
