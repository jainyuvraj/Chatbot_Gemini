import React from "react";
import { RefreshCw, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { friendlyError } from "../../utils/errorUtils";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";

export interface ErrorBannerProps {
  error: string | null;
  onClearError: () => void;
  onRetry: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({ error, onClearError, onRetry }) => {
  return (
    <AnimatePresence>
      {error && (() => {
        const { msg, icon, retryable } = friendlyError(error);
        return (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-rose-950/80 border-b border-rose-500/30 px-4 py-2.5 flex items-center justify-between gap-3 text-rose-300 text-xs z-20"
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <span className="text-base shrink-0">{icon}</span>
              <span className="truncate">{msg}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {retryable && (
                <Button
                  variant="danger"
                  size="xs"
                  icon={<RefreshCw className="w-3 h-3" />}
                  onClick={() => {
                    onClearError();
                    onRetry();
                  }}
                  className="bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-200 text-[11px] font-semibold"
                >
                  Retry
                </Button>
              )}
              <IconButton
                icon={<X className="w-4 h-4" />}
                variant="ghost"
                size="xs"
                className="hover:text-white"
                onClick={onClearError}
                title="Dismiss error"
              />
            </div>
          </motion.div>
        );
      })()}
    </AnimatePresence>
  );
};
