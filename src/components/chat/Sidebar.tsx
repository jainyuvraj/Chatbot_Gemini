import React from "react";
import { Sparkles, Plus, MessageSquare, Trash2, LogOut } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Chat, User } from "../../types";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";

export interface SidebarProps {
  sidebarOpen: boolean;
  chats: Chat[];
  activeChatId: string | null;
  user: User;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string, e: React.MouseEvent) => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  sidebarOpen,
  chats,
  activeChatId,
  user,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onLogout,
}) => {
  return (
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
            <Button
              id="new-chat-btn"
              variant="primary"
              size="xs"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={onNewChat}
              title="New Chat"
            >
              New
            </Button>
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
                  onClick={() => onSelectChat(chat.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition group flex items-center justify-between gap-2 cursor-pointer ${
                    activeChatId === chat.id
                      ? "bg-indigo-600/20 border border-indigo-500/30 text-white"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                  }`}
                >
                  <span className="truncate flex-1">{chat.title}</span>
                  <IconButton
                    icon={<Trash2 className="w-3 h-3" />}
                    variant="ghost"
                    size="xs"
                    className="opacity-0 group-hover:opacity-100 hover:text-red-400 p-0.5 rounded"
                    onClick={(e) => onDeleteChat(chat.id, e)}
                    title="Delete chat"
                  />
                </button>
              ))
            )}
          </div>

          {/* User profile at bottom */}
          <div className="p-3 border-t border-white/10 shrink-0">
            <div className="flex items-center gap-2.5 px-1">
              {user.picture ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  className="w-7 h-7 rounded-full border border-white/20"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-200 truncate">{user.name}</p>
                <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
              </div>
              <IconButton
                icon={<LogOut className="w-3.5 h-3.5" />}
                variant="ghost"
                size="sm"
                className="hover:text-red-400"
                onClick={onLogout}
                title="Sign out"
              />
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
