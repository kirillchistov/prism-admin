// src/store/useScenarioStore.ts
import { create } from "zustand";

export type ScenarioId = "dashboard" | "social" | "gmb" | "campaign" | "reviews";

export interface Scenario {
  id: ScenarioId;
  label: string;
}

interface ScenarioState {
  currentScenario: ScenarioId;
  scenarios: Scenario[];
  setScenario: (id: ScenarioId) => void;
}

export const useScenarioStore = create<ScenarioState>((set) => ({
  currentScenario: "dashboard",
  scenarios: [
    { id: "dashboard", label: "Dashboard" },
    { id: "social", label: "Social" },
    { id: "gmb", label: "GMB" },
    { id: "campaign", label: "Campaign" },
    { id: "reviews", label: "Reviews" },
  ],
  setScenario: (id) => set({ currentScenario: id }),
}));
