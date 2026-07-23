import React from "react";

export type IconButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
export type IconButtonSize = "xs" | "sm" | "md" | "lg";

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  active?: boolean;
  activeClass?: string;
  className?: string;
  style?: React.CSSProperties;
}

const variantStyles: Record<IconButtonVariant, string> = {
  primary: "bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20",
  secondary: "bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10",
  ghost: "bg-transparent hover:bg-white/5 text-slate-400 hover:text-white",
  danger: "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25",
  subtle: "bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10",
};

const sizeStyles: Record<IconButtonSize, string> = {
  xs: "p-1 rounded-md text-xs",
  sm: "p-1.5 rounded-lg text-xs",
  md: "p-2 rounded-lg text-sm",
  lg: "p-2.5 rounded-xl text-base",
};

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  variant = "ghost",
  size = "sm",
  active = false,
  activeClass = "bg-white/15 text-white",
  className = "",
  style,
  disabled,
  ...props
}) => {
  const baseClasses =
    "inline-flex items-center justify-center transition-all duration-150 cursor-pointer select-none active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100";

  const currentVariant = active ? activeClass : variantStyles[variant];
  const currentSize = sizeStyles[size];

  return (
    <button
      style={style}
      disabled={disabled}
      className={`${baseClasses} ${currentVariant} ${currentSize} ${className}`.trim()}
      {...props}
    >
      {icon}
    </button>
  );
};
