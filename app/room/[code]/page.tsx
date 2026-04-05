"use client";

import { useEffect, use } from "react";
import { useGameStore } from "@/store/gameStore";
import { usePartySocket } from "@/hooks/usePartySocket";
import WaitingRoom from "@/components/lobby/WaitingRoom";
import GameRoom from "@/components/board/GameRoom";

interface Props {
  params: Promise<{ code: string }>;
}

export default function RoomPage({ params }: Props) {
  const { code } = use(params);
  const { send } = usePartySocket(code);
  const { gameState, myPlayerId, setMyPlayerId } = useGameStore();

  useEffect(() => {
    const nickname = localStorage.getItem("nickname") ?? "Player";
    // Determine player ID from existing game state or assign fresh
    // We join when socket connects — send JOIN_ROOM once we have a playerId
    if (!myPlayerId) {
      // Assign a temp id — server will assign a color on join
      // We send JOIN_ROOM immediately; server assigns color
      const tempId = localStorage.getItem("playerId") ?? "";
      const finalId = tempId || ""; // server assigns actual color-based ID
      setMyPlayerId(finalId);
      send({
        type: "JOIN_ROOM",
        roomCode: code,
        nickname,
        playerId: finalId,
      });
    }
  }, [code, myPlayerId, send, setMyPlayerId]);

  // Once we get game state back we know our actual player ID
  useEffect(() => {
    if (!gameState || myPlayerId) return;
    // Find our player by matching our socket connection
    // The server assigns the first available color — we determine ours
    // by checking who is newest (last in the players array)
    const last = gameState.players[gameState.players.length - 1];
    if (last) {
      setMyPlayerId(last.id);
      localStorage.setItem("playerId", last.id);
    }
  }, [gameState, myPlayerId, setMyPlayerId]);

  if (!gameState) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-950 via-indigo-900 to-blue-950 flex items-center justify-center">
        <div className="text-white text-xl">Connecting to room {code}...</div>
      </div>
    );
  }

  if (gameState.status === "waiting") {
    return <WaitingRoom roomCode={code} send={send} />;
  }

  return <GameRoom roomCode={code} send={send} />;
}
