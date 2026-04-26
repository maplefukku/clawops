"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AppMode = "inspector" | "operator";

type UIState = {
  mode: AppMode;
  setMode: (m: AppMode) => void;
  agentsView: "inventory" | "risk" | "conflicts";
  setAgentsView: (v: UIState["agentsView"]) => void;
};

function coerceMode(raw: unknown): AppMode {
  if (raw === "operator" || raw === "advanced") return "operator";
  return "inspector";
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      mode: "operator",
      setMode: (m) => set({ mode: m }),
      agentsView: "inventory",
      setAgentsView: (v) => set({ agentsView: v }),
    }),
    {
      name: "clawops-ui",
      version: 1,
      migrate: (persistedState) => ({
        ...(persistedState as Partial<UIState>),
        mode: "operator",
      }),
      // Migrate old "default"/"advanced" values to explicit Phase D modes.
      onRehydrateStorage: () => (state) => {
        if (state && (state.mode as string) !== "inspector" && (state.mode as string) !== "operator") {
          state.mode = coerceMode(state.mode);
        }
      },
    },
  ),
);
