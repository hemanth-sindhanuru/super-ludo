"use client";

import { use, useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { usePartySocket } from "@/hooks/usePartySocket";
import WaitingRoom from "@/components/lobby/WaitingRoom";
import GameRoom from "@/components/board/GameRoom";

interface Props {
  params: Promise<{ code: string }>;
}

export default function RoomPage({ params }: Props) {
  const { code } = use(params);

  const [joinInfo] = useState(() => ({
    roomCode: code,
    nickname: typeof window !== "undefined"
      ? (localStorage.getItem("nickname") ?? "Player")
      : "Player",
    playerId: typeof window !== "undefined"
      ? (localStorage.getItem("playerId") ?? "")
      : "",
  }));

  const { send } = usePartySocket(joinInfo);
  const { gameState } = useGameStore();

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
