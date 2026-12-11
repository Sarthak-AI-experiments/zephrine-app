import { create } from 'zustand';

export interface BacktestResponse {
  recipe: {
    time_config: { id: string; start_date: string; end_date: string; prediction_horizon: number; train_days: number; test_days: number; created_at: string; };
    feature_configs: { id: string; recipe_id: string; selected_features: { [key: string]: number[]; }; created_at: string; }[];
    id: string;
    name: string;
    description: string;
    stock_list: string[];
    created_by: string;
    status: string;
    normalization: string;
    created_at: string;
    last_edited_at: string;
  };
  backtest_result: {
    id: string;
    recipe_id: string;
    run_at: string;
    metrics: {
      [key: string]: {
        models: {
          [key: string]: {
            in_sample: {
              accuracy: number;
              recall: number;
              f1_score: number;
              auc_roc: number;
              precision: number;
            };
            out_of_sample: {
              accuracy: number;
              recall: number;
              f1_score: number;
              auc_roc: number;
              precision: number;
            };
          };
        };
      };
    };
    activity: {
      [key: string]: {
        models: {
          [key: string]: {
            buy_and_hold: {
              buy_days: number;
              sell_days: number;
              dollars_risked: number;
              buy_activity: number;
            };
            model: {
              buy_days: number;
              sell_days: number;
              dollars_risked: number;
              buy_activity: number;
            };
          };
        };
      };
    };
    equity_curve: {
      [key: string]: {
        models: {
          [key: string]: {
            metrics: {
              buy_and_hold: {
                ending_value: number;
                activity_adjusted_value: number;
                sharp_ratio: number;
              };
              model: {
                ending_value: number;
                activity_adjusted_value: number;
                sharp_ratio: number;
              };
            };
            chart_data: {
              dates: string[];
              buy_and_hold: {
                name: string;
                values: number[];
              };
              model: {
                name: string;
                values: number[];
              };
            };
          };
        };
      };
    };
    latest_predictions: {
      [key: string]: {
        models: {
          [key: string]: {
            [key: string]: number;
          };
        };
      };
    };
    latest_probabilities: {
      [key: string]: {
        models: {
          [key: string]: {
            [key: string]: number;
          };
        };
      };
    };
    latest_date: string | null;
    total_runtime: string | null;
    trading_parameters?: {
      initial_investment: number;
      trading_fee: number;
      prob_threshold: number;
      backtest_type: string;
      strategy_type: string;
    };
  };
  feature_configs: Array<{
    id: string;
    recipe_id: string;
    selected_features: {
      [key: string]: number[];
    };
    created_at: string;
  }>;
  time_config: {
    id: string;
    start_date: string;
    end_date: string;
    prediction_horizon: number;
    train_days: number;
    test_days: number;
    created_at: string;
  };
  hyperparameters?: {
    [modelName: string]: {
      model_id: string;
      parameters: {
        hyperparams: Record<string, any>;
        prob_threshold: number;
        enable_pca: string;
        pca_variance: number;
        pca_method: string;
      };
    };
  };
}

interface BacktestStore {
  currentBacktest: BacktestResponse | null;
  isLoading: boolean;
  setCurrentBacktest: (backtest: BacktestResponse) => void;
  setLoading: (loading: boolean) => void;
  clearBacktest: () => void;
}

export const useBacktestStore = create<BacktestStore>((set) => ({
  currentBacktest: null,
  isLoading: false,
  setCurrentBacktest: (backtest) => set({ currentBacktest: backtest }),
  setLoading: (loading) => set({ isLoading: loading }),
  clearBacktest: () => set({ currentBacktest: null }),
}));
