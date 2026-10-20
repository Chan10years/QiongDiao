"use client";
import { createContext, type RefObject } from "react";

export type SceneGeometry = {
  tableY: number;
  cupX: number;
  cupY: number;
  cupScale: number;
  panelY: number;
};

// Keep all moving parts in the same viewport coordinates across scene unmounts.
export const TabletopPosition = createContext<RefObject<SceneGeometry | null> | null>(null);
