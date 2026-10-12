import type { State, VirtualSession } from "./model";

// Historical data only. Current commands do not create taste iterations or solid portions.
export type LegacyPreparation = "raw" | "dry" | "ready";
export interface LegacyTasteFeedback {
  id: string;
  resultId: string;
  recipeId: string;
  tasted: true;
  consistency: "same" | "changed" | "uncertain";
  deltas: {
    sweetness: -1 | 0 | 1;
    acidity: -1 | 0 | 1;
    body: -1 | 0 | 1;
    alcoholIntensity: -1 | 0 | 1;
  };
  notes: string;
  satisfied: boolean;
}
export type LegacyVirtualSessionSnapshot = Omit<VirtualSession, "state"> & {
  state: State | "TASTE_FEEDBACK" | "TASTE_PROPOSAL";
};
