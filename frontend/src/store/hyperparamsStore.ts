import { create } from 'zustand';
import type { BacktestResponse } from './backtestStore';

export type HyperparameterValue = string | number | boolean | null;

interface HyperparamsState {
  hyperparams: Record<string, Record<string, HyperparameterValue>>;
  setModelHyperparams: (modelName: string, params: Record<string, HyperparameterValue>) => void;
  getModelHyperparams: (modelName: string) => Record<string, HyperparameterValue>;
  loadFromBacktestResponse: (response: BacktestResponse | null) => void;
  clearHyperparams: () => void;
}

export const useHyperparamsStore = create<HyperparamsState>((set, get) => ({
  hyperparams: {},
  
  setModelHyperparams: (modelName: string, params: Record<string, HyperparameterValue>) => {
    set((state) => ({
      hyperparams: {
        ...state.hyperparams,
        [modelName.toLowerCase()]: params
      }
    }));
  },
  
  getModelHyperparams: (modelName: string) => {
    return get().hyperparams[modelName.toLowerCase()] || {};
  },
  
  loadFromBacktestResponse: (response: BacktestResponse | null) => {
    if (!response || !response.hyperparameters) return;
    
    const newHyperparams: Record<string, Record<string, HyperparameterValue>> = {};
    
    Object.entries(response.hyperparameters).forEach(([modelName, modelData]) => {
      if (modelData.parameters && modelData.parameters.hyperparams) {
        newHyperparams[modelName.toLowerCase()] = modelData.parameters.hyperparams;
      }
    });
    
    if (Object.keys(newHyperparams).length > 0) {
      set({ hyperparams: newHyperparams });
    }
  },
  
  clearHyperparams: () => {
    set({ hyperparams: {} });
  }
}));
