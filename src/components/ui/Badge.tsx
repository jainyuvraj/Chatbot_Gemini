import React from "react";

export type BadgeVariant =
  | "google"
  | "anthropic"
  | "openai"
  | "fast"
  | "medium"
  | "slow"
  | "violet"
  | "emerald"
  | "indigo"
  | "default"
  | "subtle";

export interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  google: "bg-blue-500/15 text-blue-300 border border-blue-500/25",
  anthropic: "bg-orange-500/15 text-orange-300 border border-orange-500/25",
  openai: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25",
  fast: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/20",
  medium: "bg-yellow-500/15 text-yellow-300 border border-yellow-500/20",
  slow: "bg-red-500/15 text-red-300 border border-red-500/20",
  violet: "bg-violet-500/15 text-violet-300 border border-violet-500/25",
  emerald: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25",
  indigo: "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25",
  default: "bg-white/10 text-slate-300 border border-white/10",
  subtle: "bg-white/5 text-slate-400 border border-white/5",
};

export const Badge: React.FC<BadgeProps> = ({
  variant = "default",
  className = "",
  style,
  children,
}) => {
  return (
    <span
      style={style}
      className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-medium transition-colors ${variantStyles[variant]} ${className}`.trim()}
    >
      {children}
    </span>
  );
};
