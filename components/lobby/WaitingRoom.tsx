"use client";

import { useGameStore } from "@/store/gameStore";
import type { ClientMessage } from "@/types/game";

const COLOR_CLASSES: Record<string, string> = {
  red: "bg-red-500",
  blue: "bg-blue-500",
  green: "bg-green-500",
  yellow: "bg-yellow-400",
};

interface Props {
  roomCode: string;
  send: (msg: ClientMessage) => void;
}

export default function WaitingRoom({ roomCode, send }: Props) {
  const { gameState, myPlayerId } = useGameStore();
  if (!gameState) return null;

  const players = gameState.players;
  const canStart = players.length >= 2;
  const isHost = players.length > 0 && players[0].id === myPlayerId;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-950 via-indigo-900 to-blue-950 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 w-full max-w-md shadow-2xl">
        <div className="text-center mb-6">
          <p className="text-indigo-200 text-sm mb-1">Room Code</p>
          <p className="text-white text-3xl font-black font-mono tracking-widest">
            {roomCode}
          </p>
          <p className="text-indigo-300 text-xs mt-1">Share this code with friends</p>
        </div>

        <div className="space-y-2 mb-6">
          {Array.from({ length: 4 }).map((_, i) => {
            const player = players[i];
            return (
              <div
                key={i}
                className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-3 border border-white/10"
              >
                {player ? (
                  <>
                    <div
                      className={`w-4 h-4 rounded-full ${COLOR_CLASSES[player.color] ?? "bg-gray-400"}`}
                    />
                    <span className="text-white font-medium">{player.nickname}</span>
                    {player.id === myPlayerId && (
                      <span className="ml-auto text-indigo-300 text-xs">(you)</span>
                    )}
                  </>
                ) : (
                  <>
                    <div className="w-4 h-4 rounded-full bg-white/20" />
                    <span className="text-white/30 text-sm">Waiting for player...</span>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {canStart && (
          <button
            onClick={() => send({ type: "READY" })}
            className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl transition-colors"
          >
            Start Game {players.length < 4 && `(${players.length}/4 players)`}
          </button>
        )}

        {!canStart && (
          <p className="text-center text-indigo-300 text-sm">
            Waiting for at least 2 players to join...
          </p>
        )}
      </div>
    </div>
  );
}
