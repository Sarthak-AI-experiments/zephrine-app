import { create } from 'zustand';

interface RecipeParameters {
  name: string;
  description: string;
  stock_list: string[];
  normalization: string;
  start_date: string;
  end_date: string;
  prediction_horizon: number;
  train_days: number;
  test_days: number;
  selected_features: Record<string, number[]>;
  models_to_run: string[];
}

interface RecipeParameterStore {
  recipeParameters: RecipeParameters | null;
  setRecipeParameters: (response: any) => void;
  clearRecipeParameters: () => void;
}

export const useRecipeParameterStore = create<RecipeParameterStore>((set) => ({
  recipeParameters: null,

  setRecipeParameters: (response) => {
    const mandatoryFeatures = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"];
    
    const responseFeatures = response.feature_configs[0]?.selected_features || {};
    
    mandatoryFeatures.forEach((feature) => {
      if ((feature in responseFeatures)) {
        responseFeatures[feature] = [];
      }
    });


    const parameters: RecipeParameters = {
      name: response.recipe.name,
      description: response.recipe.description,
      stock_list: response.recipe.stock_list,
      normalization: response.recipe.normalization,
      start_date: response.time_config.start_date,
      end_date: response.time_config.end_date,
      prediction_horizon: response.time_config.prediction_horizon,
      train_days: response.time_config.train_days,
      test_days: response.time_config.test_days,
      selected_features: responseFeatures,
      models_to_run: Object.keys(response.backtest_result?.metrics?.[response.recipe.stock_list[0]]?.models || {})
    };
    set({ recipeParameters: parameters });
  },

  clearRecipeParameters: () => set({ recipeParameters: null })
}));
