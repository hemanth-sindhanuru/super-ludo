"use client";

import { useEffect, useRef, useCallback } from "react";
import PartySocket from "partysocket";
import type { ClientMessage, ServerMessage } from "@/types/game";
import { useGameStore } from "@/store/gameStore";

const PARTYKIT_HOST =
  process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? "localhost:1999";

interface JoinInfo {
  roomCode: string;
  nickname: string;
  playerId: string;
}

export function usePartySocket(joinInfo: JoinInfo) {
  const { roomCode, nickname, playerId } = joinInfo;
  const socketRef = useRef<PartySocket | null>(null);
  const { setGameState, setBlitzOptions, setMyPlayerId } = useGameStore();

  useEffect(() => {
    const socket = new PartySocket({
      host: PARTYKIT_HOST,
      room: roomCode,
    });

    socketRef.current = socket;

    // Send JOIN_ROOM as soon as the socket opens — fires on every (re)connect
    socket.addEventListener("open", () => {
      socket.send(JSON.stringify({
        type: "JOIN_ROOM",
        roomCode,
        nickname,
        playerId,
      }));
    });

    socket.addEventListener("message", (event) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data) as ServerMessage;
      } catch {
        return;
      }

      switch (msg.type) {
        case "GAME_STATE":
          setGameState(msg.state);
          break;
        case "SUPERPOWER_ACTIVATED":
          if (msg.blitzOptions) {
            setBlitzOptions(msg.blitzOptions);
          }
          break;
        case "YOU_ARE":
          setMyPlayerId(msg.playerId);
          localStorage.setItem("playerId", msg.playerId);
          break;
        case "ERROR":
          console.error("Server error:", msg.code, msg.message);
          break;
      }
    });

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [roomCode, nickname, playerId, setGameState, setBlitzOptions, setMyPlayerId]);

  const send = useCallback((msg: ClientMessage) => {
    socketRef.current?.send(JSON.stringify(msg));
  }, []);

  return { send };
}
