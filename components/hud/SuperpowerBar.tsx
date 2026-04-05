"use client";

import { useGameStore } from "@/store/gameStore";
import { SUPERPOWER_DEFINITIONS } from "@/lib/superpowers/definitions";
import type { SuperpowerId } from "@/types/game";

const ICONS: Record<SuperpowerId, string> = {
  blitz_roll: "⚡",
  phantom_step: "👻",
  iron_shield: "🛡️",
  recall: "🪃",
  mirror_swap: "🔄",
  time_freeze: "⏳",
  double_march: "🏃",
};

interface Props {
  onActivate: (instanceKey: string, superpowerId: SuperpowerId) => void;
  isMyTurn: boolean;
}

export default function SuperpowerBar({ onActivate, isMyTurn }: Props) {
  const { gameState, myPlayerId, activatingSuperpower } = useGameStore();
  if (!gameState || !myPlayerId) return null;

  const inventory = gameState.superpowerInventory[myPlayerId] ?? [];

  if (inventory.length === 0) {
    return (
      <div className="text-white/30 text-xs text-center py-2">
        No superpowers
      </div>
    );
  }

  return (
    <div>
      <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Your Superpowers</p>
      <div className="flex flex-wrap gap-2">
        {inventory.map((sp) => {
          const def = SUPERPOWER_DEFINITIONS[sp.id];
          const isActive = activatingSuperpower?.instanceKey === sp.instanceKey;
          return (
            <button
              key={sp.instanceKey}
              onClick={() => isMyTurn && onActivate(sp.instanceKey, sp.id)}
              disabled={!isMyTurn}
              title={`${def.name}: ${def.description}`}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
                ${isActive
                  ? "bg-purple-600 border-purple-400 text-white scale-105"
                  : isMyTurn
                  ? "bg-white/10 border-white/20 text-white hover:bg-white/20 cursor-pointer"
                  : "bg-white/5 border-white/10 text-white/40 cursor-not-allowed"
                }`}
            >
              <span>{ICONS[sp.id]}</span>
              <span>{def.name}</span>
            </button>
          );
        })}
      </div>
      {activatingSuperpower && (
        <p className="text-purple-300 text-xs mt-2 animate-pulse">
          Click a target to use {SUPERPOWER_DEFINITIONS[activatingSuperpower.superpowerId].name}
        </p>
      )}
    </div>
  );
}
