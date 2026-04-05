"use client";

import { useEffect, useRef, use } from "react";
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
  const { gameState } = useGameStore();
  const joinedRef = useRef(false);

  useEffect(() => {
    if (joinedRef.current) return;
    joinedRef.current = true;

    const nickname = localStorage.getItem("nickname") ?? "Player";
    const savedPlayerId = localStorage.getItem("playerId") ?? "";

    send({
      type: "JOIN_ROOM",
      roomCode: code,
      nickname,
      playerId: savedPlayerId,
    });
  }, [code, send]);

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
