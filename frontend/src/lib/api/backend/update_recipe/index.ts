import { API_URL } from "@/config/brand";
import { useAuthStore } from '@/store/authStore';
import type { BacktestResponse } from '@/store/backtestStore';
const API_BASE_URL = `${API_URL}/api/v2`;

type Recipe = BacktestResponse['recipe'];

export interface UpdateRecipeRequest {
  recipe_id: string;
  recipe: {
    name: string;
    tickers: string[];
    start_date: string;
    end_date: string;
    indicators: {
      [key: string]: number[];
    };
    pred_horizon: number;
    aggregation_method: string;
    indicator_comp: string;
    in_sample: number;
    out_of_sample: number;
    initial_investment: number;
    annual_risk_free_rate: number;
    trading_fee: number;
    prob_threshold: number;
    enable_pca: 'Y' | 'N';
    pca_variance: number;
    pca_type: string;
    norm_method: string;
    models_to_run: string[];
    feature_importance_switch: 'Y' | 'N';
    backtest_type?: string;
    strategy_type?: string;
    hyperparams?: {
      [modelName: string]: Record<string, any>;
    };
  };
}

export interface UpdateRecipeResponse {
  status: string;
  message: string;
  data: {
    recipe: Recipe;
  };
}

interface ApiError extends Error {
  response?: { data: any };
}

export const updateRecipe = async (
  request: UpdateRecipeRequest
): Promise<UpdateRecipeResponse> => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/recipes/${request.recipe_id}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${useAuthStore.getState().token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request.recipe),
      }
    );

    const data = await response.json();
    
    if (!response.ok) {
      const error = new Error(data.message || `HTTP error! status: ${response.status}`) as ApiError;
      error.response = { data };
      throw error;
    }
    
    return data;
  } catch (error) {
    console.error('Error updating recipe:', error);
    throw error;
  }
};