import React from "react";
import { PERSONALITIES, Personality } from "../../types";

export interface PersonalityBarProps {
  currentPersonality: Personality;
  onSelectPersonality: (personality: Personality) => void;
  className?: string;
  style?: React.CSSProperties;
}

export const PersonalityBar: React.FC<PersonalityBarProps> = ({
  currentPersonality,
  onSelectPersonality,
  className = "",
  style,
}) => {
  return (
    <section
      style={style}
      className={`bg-white/5 border-b border-white/10 p-2.5 flex items-center gap-2 flex-wrap shrink-0 ${className}`.trim()}
    >
      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-1">
        Personality:
      </span>
      {PERSONALITIES.map((pers) => {
        const isActive = currentPersonality.id === pers.id;
        return (
          <button
            key={pers.id}
            onClick={() => onSelectPersonality(pers)}
            title={pers.description}
            className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition cursor-pointer select-none ${
              isActive
                ? "bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/25"
                : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
            }`}
          >
            <span>{pers.emoji}</span>
            <span>{pers.name}</span>
          </button>
        );
      })}
    </section>
  );
};
