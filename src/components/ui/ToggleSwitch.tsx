import React from "react";

export interface ToggleSwitchProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  icon?: React.ReactNode;
  activeColor?: "indigo" | "violet" | "emerald";
  size?: "sm" | "md";
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  disabled?: boolean;
}

const colorMap = {
  indigo: {
    bg: "bg-indigo-600/80 border-indigo-500 text-white shadow-lg shadow-indigo-500/20",
    pill: "bg-indigo-400",
    textActive: "text-indigo-300 font-semibold",
  },
  violet: {
    bg: "bg-violet-600/80 border-violet-500 text-white shadow-lg shadow-violet-500/20",
    pill: "bg-violet-400",
    textActive: "text-violet-200 font-semibold",
  },
  emerald: {
    bg: "bg-emerald-600/80 border-emerald-500 text-white shadow-lg shadow-emerald-500/20",
    pill: "bg-emerald-400",
    textActive: "text-emerald-300 font-semibold",
  },
};

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  label,
  icon,
  activeColor = "indigo",
  size = "md",
  className = "",
  style,
  title,
  disabled = false,
}) => {
  const scheme = colorMap[activeColor];
  const sizeClasses = size === "sm" ? "h-4 w-7" : "h-5 w-9";
  const pillTranslate = size === "sm" ? (checked ? "translate-x-3.5" : "translate-x-0.5") : (checked ? "translate-x-4" : "translate-x-0");
  const dotSize = size === "sm" ? "h-3 w-3" : "h-4 w-4";

  return (
    <button
      type="button"
      title={title}
      style={style}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg border transition cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed ${
        checked
          ? scheme.bg
          : "bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10"
      } ${className}`.trim()}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {label && <span>{label}</span>}

      {/* Pill Track */}
      <span
        className={`relative inline-flex ${sizeClasses} rounded-full transition-colors ${
          checked ? scheme.pill : "bg-white/20"
        }`}
      >
        <span
          className={`absolute top-0.5 ${dotSize} rounded-full bg-white shadow transition-transform ${pillTranslate}`}
        />
      </span>
    </button>
  );
};
