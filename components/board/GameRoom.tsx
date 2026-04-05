"use client";

import { useGameStore } from "@/store/gameStore";
import { useSuperpower } from "@/hooks/useSuperpower";
import { useDice } from "@/hooks/useDice";
import TurnIndicator from "@/components/hud/TurnIndicator";
import GameLog from "@/components/hud/GameLog";
import SuperpowerBar from "@/components/hud/SuperpowerBar";
import LudoBoard from "./LudoBoard";
import type { ClientMessage, SuperpowerId } from "@/types/game";
import { useEffect } from "react";

interface Props {
  roomCode: string;
  send: (msg: ClientMessage) => void;
}

export default function GameRoom({ roomCode, send }: Props) {
  const { gameState, myPlayerId, blitzOptions, setBlitzOptions } = useGameStore();
  const { isRolling, displayValue, startRollAnimation } = useDice();
  const { isTargeting, activateSuperpower, handlePieceClick, handlePlayerClick, cancelTargeting } =
    useSuperpower(send as (msg: { type: string; [key: string]: unknown }) => void);

  // Trigger dice animation when diceValue changes
  useEffect(() => {
    if (gameState?.diceValue && gameState.turnPhase === "move") {
      startRollAnimation(gameState.diceValue);
    }
  }, [gameState?.diceValue, gameState?.turnPhase]);

  if (!gameState) return null;

  const gs = gameState; // narrowed non-null ref for use inside inner functions
  const currentPlayer = gs.players[gs.currentPlayerIndex];
  const isMyTurn = currentPlayer?.id === myPlayerId;

  function handleRollDice() {
    if (!isMyTurn || gs.turnPhase !== "roll") return;
    send({ type: "ROLL_DICE" });
  }

  function handleBlitzChoice(value: number) {
    setBlitzOptions(null);
    send({ type: "ROLL_DICE", chosenValue: value });
  }

  function handleActivateSuperpower(instanceKey: string, superpowerId: SuperpowerId) {
    activateSuperpower(instanceKey, superpowerId);
  }

  if (gs.status === "game_over") {
    const winner = gs.players.find((p) => p.id === gs.winner);
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-950 via-indigo-900 to-blue-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-6xl mb-4">🏆</p>
          <h2 className="text-4xl font-black text-white mb-2">
            {winner?.nickname} wins!
          </h2>
          <p className="text-indigo-200">{myPlayerId === gs.winner ? "Congratulations!" : "Better luck next time!"}</p>
          <button
            onClick={() => window.location.href = "/"}
            className="mt-6 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-8 rounded-xl transition-colors"
          >
            Play Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-950 via-indigo-900 to-blue-950 p-4">
      <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-4 items-start">
        {/* Board */}
        <div className="flex-1 flex justify-center">
          <LudoBoard
            onPieceClick={(pieceId, ownerId) => {
              if (isTargeting) {
                handlePieceClick(pieceId, ownerId);
              } else if (isMyTurn && gs.turnPhase === "move") {
                send({ type: "MOVE_PIECE", pieceId });
              }
            }}
          />
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-72 space-y-3">
          {/* Room code */}
          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-center">
            <span className="text-white/40 text-xs">Room: </span>
            <span className="text-white font-mono font-bold tracking-widest">{roomCode}</span>
          </div>

          <TurnIndicator />

          {/* Dice */}
          <div className="bg-white/10 border border-white/20 rounded-xl p-4 text-center">
            <div className="text-5xl font-black text-white mb-3">
              {displayValue ?? (gs.diceValue ?? "?")}
            </div>
            {isMyTurn && gs.turnPhase === "roll" && (
              <button
                onClick={handleRollDice}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-xl transition-colors"
              >
                Roll Dice
              </button>
            )}
            {!isMyTurn && (
              <p className="text-white/40 text-sm">Waiting for {currentPlayer?.nickname}...</p>
            )}
          </div>

          {/* Blitz roll choice */}
          {blitzOptions && isMyTurn && (
            <div className="bg-purple-900/50 border border-purple-500/30 rounded-xl p-4">
              <p className="text-purple-200 text-sm font-bold mb-2">Choose your Blitz Roll:</p>
              <div className="flex gap-2">
                {blitzOptions.map((v, i) => (
                  <button
                    key={i}
                    onClick={() => handleBlitzChoice(v)}
                    className="flex-1 bg-purple-600 hover:bg-purple-500 text-white text-2xl font-black py-3 rounded-xl transition-colors"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Players list */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-3">
            <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Players</p>
            <div className="space-y-1.5">
              {gs.players.map((player) => {
                const isCurrent = player.id === currentPlayer?.id;
                const isFrozen = (gs.frozenPlayers[player.id] ?? 0) > 0;
                const finished = gs.pieces
                  .filter((p) => p.playerId === player.id)
                  .filter((p) => p.finished).length;
                return (
                  <div
                    key={player.id}
                    onClick={() => isTargeting && handlePlayerClick(player.id)}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm
                      ${isCurrent ? "bg-white/10" : ""}
                      ${isTargeting ? "cursor-pointer hover:bg-white/10" : ""}
                    `}
                  >
                    <div className={`w-2.5 h-2.5 rounded-full bg-${player.color}-500`} />
                    <span className={`flex-1 ${player.connected ? "text-white" : "text-white/30"}`}>
                      {player.nickname}
                      {player.id === myPlayerId && " (you)"}
                    </span>
                    {isFrozen && <span title="Frozen">⏳</span>}
                    <span className="text-white/40 text-xs">{finished}/4</span>
                  </div>
                );
              })}
            </div>
          </div>

          <SuperpowerBar
            onActivate={handleActivateSuperpower}
            isMyTurn={isMyTurn}
          />

          {isTargeting && (
            <button
              onClick={cancelTargeting}
              className="w-full text-white/60 hover:text-white text-sm py-2 border border-white/10 rounded-xl transition-colors"
            >
              Cancel
            </button>
          )}

          <GameLog />
        </div>
      </div>
    </div>
  );
}
