"use client";

import { useGameStore } from "@/store/gameStore";

const COLOR_TEXT: Record<string, string> = {
  red: "text-red-400",
  blue: "text-blue-400",
  green: "text-green-400",
  yellow: "text-yellow-400",
};

export default function TurnIndicator() {
  const { gameState, myPlayerId } = useGameStore();
  if (!gameState) return null;

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const isMyTurn = currentPlayer?.id === myPlayerId;
  const timerPercent = Math.max(0, (gameState.turnTimer / 30) * 100);

  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-3">
      <div className="flex items-center justify-between mb-2">
        <span className={`font-bold text-sm ${COLOR_TEXT[currentPlayer?.color] ?? "text-white"}`}>
          {isMyTurn ? "Your turn!" : `${currentPlayer?.nickname}'s turn`}
        </span>
        <span className="text-white/60 text-xs">{gameState.turnTimer}s</span>
      </div>
      <div className="w-full bg-white/10 rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full transition-all duration-1000 ${
            timerPercent < 33 ? "bg-red-500" : timerPercent < 66 ? "bg-yellow-400" : "bg-green-500"
          }`}
          style={{ width: `${timerPercent}%` }}
        />
      </div>
      <p className="text-white/40 text-xs mt-1 capitalize">
        Phase: {gameState.turnPhase.replace("_", " ")}
      </p>
    </div>
  );
}
