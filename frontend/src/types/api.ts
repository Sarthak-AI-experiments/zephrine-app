export interface RecipePayload {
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
  strategy_type: string;
  hyperparameters?: {
    [modelName: string]: {
      parameters: {
        hyperparams: Record<string, any>;
      };
    };
  };
}

export interface RecipeResponse {
  status: string;
  data: any;
  message: string;
}