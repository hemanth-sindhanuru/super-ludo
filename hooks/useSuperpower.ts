"use client";

import { useCallback } from "react";
import { useGameStore } from "@/store/gameStore";
import type { PieceId, PlayerId, SuperpowerId } from "@/types/game";
import { SUPERPOWER_DEFINITIONS } from "@/lib/superpowers/definitions";

export function useSuperpower(
  send: (msg: { type: string; [key: string]: unknown }) => void
) {
  const {
    activatingSuperpower,
    selectedPieceId,
    startSuperpowerTargeting,
    cancelSuperpowerTargeting,
    selectPiece,
    gameState,
    myPlayerId,
  } = useGameStore();

  const activateSuperpower = useCallback(
    (instanceKey: string, superpowerId: SuperpowerId) => {
      const def = SUPERPOWER_DEFINITIONS[superpowerId];
      if (def.targetingType === "none") {
        // Fire immediately
        send({
          type: "USE_SUPERPOWER",
          instanceKey,
          superpowerId,
        });
      } else {
        // Enter targeting mode
        startSuperpowerTargeting(instanceKey, superpowerId);
      }
    },
    [send, startSuperpowerTargeting]
  );

  const handlePieceClick = useCallback(
    (pieceId: PieceId, ownerId: PlayerId) => {
      if (!activatingSuperpower) return false; // not in targeting mode

      const { instanceKey, superpowerId } = activatingSuperpower;
      const def = SUPERPOWER_DEFINITIONS[superpowerId];

      if (def.targetingType === "own_piece") {
        if (ownerId !== myPlayerId) return true; // invalid target
        send({
          type: "USE_SUPERPOWER",
          instanceKey,
          superpowerId,
          targetPieceId: pieceId,
        });
        cancelSuperpowerTargeting();
        return true;
      }

      if (def.targetingType === "enemy_piece") {
        if (ownerId === myPlayerId) return true; // invalid target
        send({
          type: "USE_SUPERPOWER",
          instanceKey,
          superpowerId,
          targetPieceId: pieceId,
        });
        cancelSuperpowerTargeting();
        return true;
      }

      if (def.targetingType === "any_two_pieces") {
        if (!selectedPieceId) {
          selectPiece(pieceId);
          return true;
        }
        send({
          type: "USE_SUPERPOWER",
          instanceKey,
          superpowerId,
          targetPieceId: selectedPieceId,
          targetPieceId2: pieceId,
        });
        cancelSuperpowerTargeting();
        return true;
      }

      return false;
    },
    [activatingSuperpower, myPlayerId, selectedPieceId, send, cancelSuperpowerTargeting, selectPiece]
  );

  const handlePlayerClick = useCallback(
    (targetPlayerId: PlayerId) => {
      if (!activatingSuperpower) return;
      const { instanceKey, superpowerId } = activatingSuperpower;
      const def = SUPERPOWER_DEFINITIONS[superpowerId];
      if (def.targetingType !== "opponent") return;

      send({
        type: "USE_SUPERPOWER",
        instanceKey,
        superpowerId,
        targetPlayerId,
      });
      cancelSuperpowerTargeting();
    },
    [activatingSuperpower, send, cancelSuperpowerTargeting]
  );

  return {
    isTargeting: activatingSuperpower !== null,
    targetingSuperpower: activatingSuperpower,
    activateSuperpower,
    handlePieceClick,
    handlePlayerClick,
    cancelTargeting: cancelSuperpowerTargeting,
  };
}
