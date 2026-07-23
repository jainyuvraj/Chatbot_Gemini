import React from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "violet"
  | "subtle";

export type ButtonSize = "xs" | "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  loading?: boolean;
  fullWidth?: boolean;
  /** Passable custom Tailwind / CSS classes to override default styling */
  className?: string;
  /** Passable inline CSS styles for maximum customizability */
  style?: React.CSSProperties;
  /** Optional custom background class for deep customization */
  customBg?: string;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 border border-indigo-500/30",
  secondary:
    "bg-white/10 hover:bg-white/15 text-slate-200 border border-white/10 shadow-sm",
  outline:
    "bg-transparent hover:bg-white/5 text-slate-300 border border-white/20 hover:border-white/40",
  ghost:
    "bg-transparent hover:bg-white/5 text-slate-400 hover:text-white border border-transparent",
  danger:
    "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 shadow-sm",
  violet:
    "bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-500/25 border border-violet-500/30",
  subtle:
    "bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10",
};

const sizeStyles: Record<ButtonSize, string> = {
  xs: "px-2 py-1 text-[11px] rounded-md gap-1",
  sm: "px-2.5 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-3.5 py-2 text-xs font-semibold rounded-xl gap-2",
  lg: "px-5 py-2.5 text-sm font-semibold rounded-xl gap-2.5",
};

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  icon,
  iconPosition = "left",
  loading = false,
  fullWidth = false,
  customBg,
  className = "",
  style,
  children,
  disabled,
  ...props
}) => {
  const baseClasses =
    "inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer select-none active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100";

  const selectedVariant = customBg ? customBg : variantStyles[variant];
  const selectedSize = sizeStyles[size];
  const widthClass = fullWidth ? "w-full" : "";

  return (
    <button
      style={style}
      disabled={disabled || loading}
      className={`${baseClasses} ${selectedVariant} ${selectedSize} ${widthClass} ${className}`.trim()}
      {...props}
    >
      {loading ? (
        <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
      ) : (
        icon && iconPosition === "left" && <span className="shrink-0">{icon}</span>
      )}

      {children && <span>{children}</span>}

      {!loading && icon && iconPosition === "right" && (
        <span className="shrink-0">{icon}</span>
      )}
    </button>
  );
};
