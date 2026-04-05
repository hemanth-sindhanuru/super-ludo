import type { SuperpowerDefinition, SuperpowerId } from "@/types/game";

export const SUPERPOWER_DEFINITIONS: Record<SuperpowerId, SuperpowerDefinition> = {
  blitz_roll: {
    id: "blitz_roll",
    name: "Blitz Roll",
    description: "Roll the dice twice and choose which result to use. The chosen roll does not grant a bonus turn even if it's a 6.",
    targetingType: "none",
  },
  phantom_step: {
    id: "phantom_step",
    name: "Phantom Step",
    description: "Move one of your pieces to any safe cell on the outer board without rolling.",
    targetingType: "own_piece",
  },
  iron_shield: {
    id: "iron_shield",
    name: "Iron Shield",
    description: "Your chosen piece cannot be captured for 3 turns. A glowing ring marks the protection.",
    targetingType: "own_piece",
  },
  recall: {
    id: "recall",
    name: "Recall",
    description: "Teleport one enemy piece back to their board entry point. It is not sent to base — just reset to where they entered.",
    targetingType: "enemy_piece",
  },
  mirror_swap: {
    id: "mirror_swap",
    name: "Mirror Swap",
    description: "Swap the board positions of any two pieces on the outer board. Cannot target pieces in base or home column.",
    targetingType: "any_two_pieces",
  },
  time_freeze: {
    id: "time_freeze",
    name: "Time Freeze",
    description: "Skip the next player's entire turn. They see a 'Frozen' indicator and their turn passes.",
    targetingType: "opponent",
  },
  double_march: {
    id: "double_march",
    name: "Double March",
    description: "Apply your dice roll to two of your pieces in one turn. Both moves must be valid; if only one is valid, that one moves.",
    targetingType: "none",
  },
};

export const ALL_SUPERPOWER_IDS: SuperpowerId[] = Object.keys(
  SUPERPOWER_DEFINITIONS
) as SuperpowerId[];
