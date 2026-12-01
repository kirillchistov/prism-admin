import { create } from 'zustand';
import type { ScenarioId } from '../types';

interface AppState {
  activeScenario: ScenarioId | null;
  setActiveScenario: (scenario: ScenarioId | null) => void;
  businessName: string;
  businessLocation: string;
}

export const useAppStore = create<AppState>((set) => ({
  activeScenario: null,
  setActiveScenario: (scenario) => set({ activeScenario: scenario }),
  businessName: 'Luna Boutique',
  businessLocation: 'Madrid, España'
}));
