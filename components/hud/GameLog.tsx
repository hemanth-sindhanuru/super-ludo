"use client";

import { useGameStore } from "@/store/gameStore";

const TYPE_COLORS: Record<string, string> = {
  move: "text-white/70",
  capture: "text-red-300",
  superpower: "text-purple-300",
  system: "text-indigo-300",
};

export default function GameLog() {
  const { gameState } = useGameStore();
  if (!gameState) return null;

  const entries = [...gameState.log].reverse().slice(0, 8);

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-3 max-h-40 overflow-y-auto">
      <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Game Log</p>
      <div className="space-y-1">
        {entries.map((entry, i) => (
          <p key={i} className={`text-xs ${TYPE_COLORS[entry.type] ?? "text-white/50"}`}>
            {entry.message}
          </p>
        ))}
        {entries.length === 0 && (
          <p className="text-white/20 text-xs">No events yet</p>
        )}
      </div>
    </div>
  );
}
