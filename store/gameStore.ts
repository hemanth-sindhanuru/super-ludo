import { create } from "zustand";
import type {
  GameState,
  PieceId,
  PlayerId,
  SuperpowerId,
} from "@/types/game";

interface UIState {
  // The local player's color/ID (set from localStorage on join)
  myPlayerId: PlayerId | null;
  // Superpower targeting flow
  activatingSuperpower: {
    instanceKey: string;
    superpowerId: SuperpowerId;
  } | null;
  selectedPieceId: PieceId | null;
  // Blitz roll options (shown when server sends blitzOptions)
  blitzOptions: [number, number] | null;
}

interface GameStore extends UIState {
  gameState: GameState | null;

  // Actions
  setGameState: (state: GameState) => void;
  setMyPlayerId: (id: PlayerId) => void;
  startSuperpowerTargeting: (instanceKey: string, superpowerId: SuperpowerId) => void;
  cancelSuperpowerTargeting: () => void;
  selectPiece: (pieceId: PieceId) => void;
  setBlitzOptions: (options: [number, number] | null) => void;
  reset: () => void;
}

const initialUIState: UIState = {
  myPlayerId: null,
  activatingSuperpower: null,
  selectedPieceId: null,
  blitzOptions: null,
};

export const useGameStore = create<GameStore>((set) => ({
  gameState: null,
  ...initialUIState,

  setGameState: (state) => set({ gameState: state }),

  setMyPlayerId: (id) => set({ myPlayerId: id }),

  startSuperpowerTargeting: (instanceKey, superpowerId) =>
    set({ activatingSuperpower: { instanceKey, superpowerId }, selectedPieceId: null }),

  cancelSuperpowerTargeting: () =>
    set({ activatingSuperpower: null, selectedPieceId: null }),

  selectPiece: (pieceId) => set({ selectedPieceId: pieceId }),

  setBlitzOptions: (options) => set({ blitzOptions: options }),

  reset: () => set({ gameState: null, ...initialUIState }),
}));
