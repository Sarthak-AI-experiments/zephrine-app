import { API_URL } from "@/config/brand";
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { createRecipe } from '@/lib/api/backend/recipes';
import { format } from 'date-fns';
import { updateRecipe, type UpdateRecipeRequest } from '@/lib/api/backend/update_recipe';
import { useBacktestStore } from '@/store/backtestStore';
import { useAuthStore } from '@/store/authStore';
import { showErrorToast, showSuccessToast } from '@/components/HeroUI/Toast';
import { useHyperparamsStore } from './hyperparamsStore';

export const mandatoryFeatures = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"];

const defaultSelectedFeatures = mandatoryFeatures.map(feature => ({
  feature,
  period: ""
}));

interface Feature {
  feature: string;
  period: string;
}

interface RecipeState {
  timeGranularity: string;
  predictionHorizon: string;
  inSampleDays: string;
  outSampleDays: string;
  selectedFeature: string;
  selectedPeriod: string;
  normalizationMethod: Set<string>;
  selectedAIModels: string[];
  startDate: Date | null;
  endDate: Date | null;
  isPCAEnabled: boolean;
  pcaVarianceThreshold: string;
  pcaMethod: string;
  selectedFeatures: Feature[];
  isFeatureImportanceEnabled: boolean;
  selectedStocks: string[];
  apiResponse: any | null;
  recipeTitle: string;

  initialInvestment: string;
  annualRiskFreeRate: string;
  tradingFee: string;
  probThreshold: string;
  backtestType: string;
  strategyType: string;

  isParametersSelected: boolean;
  isLoading: boolean;
  loadingProgress: number;
  loadingText: string;
  showResults: boolean;

  viewMode: 'summary' | 'detailed';
  equityCurveData: any[];
  classificationMetricsData: any[];
  activityData: any[];

  setTimeGranularity: (value: string) => void;
  setPredictionHorizon: (value: string) => void;
  setInSampleDays: (value: string) => void;
  setOutSampleDays: (value: string) => void;
  setSelectedFeature: (value: string) => void;
  setSelectedPeriod: (value: string) => void;
  setNormalizationMethod: (value: Set<string>) => void;
  setSelectedAIModels: (value: string[]) => void;
  setStartDate: (value: Date | null) => void;
  setEndDate: (value: Date | null) => void;
  setIsPCAEnabled: (value: boolean) => void;
  setPcaVarianceThreshold: (value: string) => void;
  setPcaMethod: (value: string) => void;
  setSelectedFeatures: (value: Feature[]) => void;
  addFeature: (feature: Feature) => void;
  removeFeature: (feature: Feature) => void;
  setIsFeatureImportanceEnabled: (value: boolean) => void;
  setSelectedStocks: (value: string[]) => void;
  addStock: (stock: string) => void;
  removeStock: (stock: string) => void;
  setIsParametersSelected: (value: boolean) => void;
  setIsLoading: (value: boolean) => void;
  setLoadingProgress: (value: number) => void;
  setLoadingText: (value: string) => void;
  setShowResults: (value: boolean) => void;
  setApiResponse: (value: any) => void;
  setViewMode: (value: 'summary' | 'detailed') => void;
  setEquityCurveData: (value: any[]) => void;
  setClassificationMetricsData: (value: any[]) => void;
  setActivityData: (value: any[]) => void;
  setRecipeTitle: (value: string) => void;
  setInitialInvestment: (value: string) => void;
  setAnnualRiskFreeRate: (value: string) => void;
  setTradingFee: (value: string) => void;
  setProbThreshold: (value: string) => void;
  setBacktestType: (value: string) => void;
  setStrategyType: (value: string) => void;
  prefillRecipeData: (data: {
    recipe: {
      name: string;
      description: string;
      stock_list: string[];
      normalization: string;
    };
    feature_configs: Array<{
      selected_features: Record<string, number[]>;
    }>;
    time_config: {
      start_date: string;
      end_date: string;
      prediction_horizon: number;
      train_days: number;
      test_days: number;
    };
  }) => void;

  runRecipe: () => Promise<void>;
  resetRecipe: () => void;
}

export const useRecipeStore = create<RecipeState>()(
  devtools((set, get) => ({
    timeGranularity: 'Day',
    predictionHorizon: '3',
    inSampleDays: '22',
    outSampleDays: '2',
    selectedFeature: 'Select Feature',
    selectedPeriod: 'Select Number of Days',
    normalizationMethod: new Set(['minmax']),
    selectedAIModels: [],
    startDate: null,
    endDate: null,
    isPCAEnabled: false,
    pcaVarianceThreshold: '0.4',
    pcaMethod: 'MinMax',
    selectedFeatures: defaultSelectedFeatures,
    isFeatureImportanceEnabled: false,
    selectedStocks: [],
    apiResponse: null,
    recipeTitle: '',

    initialInvestment: '1000',
    annualRiskFreeRate: '0',
    tradingFee: '0',
    probThreshold: '0.5',
    backtestType: 'fixed',
    strategyType: 'Long',

    isParametersSelected: false,
    isLoading: false,
    loadingProgress: 0,
    loadingText: '',
    showResults: false,

    viewMode: 'summary',
    equityCurveData: [],
    classificationMetricsData: [],
    activityData: [],

    setTimeGranularity: (value) => set({ timeGranularity: value }),
    setPredictionHorizon: (value) => set({ predictionHorizon: value }),
    setInSampleDays: (value) => set({ inSampleDays: value }),
    setOutSampleDays: (value) => set({ outSampleDays: value }),
    setSelectedFeature: (value) => set({ selectedFeature: value }),
    setSelectedPeriod: (value) => set({ selectedPeriod: value }),
    setNormalizationMethod: (value) => set({ normalizationMethod: value }),
    setSelectedAIModels: (value) => set({ selectedAIModels: value }),
    setStartDate: (value) => set({ startDate: value }),
    setEndDate: (value) => set({ endDate: value }),
    setIsPCAEnabled: (value) => set({ isPCAEnabled: value }),
    setPcaVarianceThreshold: (value) => set({ pcaVarianceThreshold: value }),
    setPcaMethod: (value) => set({ pcaMethod: value }),
    setSelectedFeatures: (value) => set({ selectedFeatures: value }),
    setIsFeatureImportanceEnabled: (value) => set({ isFeatureImportanceEnabled: value }),
    setSelectedStocks: (value) => set({ selectedStocks: value }),
    setRecipeTitle: (value) => set({ recipeTitle: value }),
    setInitialInvestment: (value) => set({ initialInvestment: value }),
    setAnnualRiskFreeRate: (value) => set({ annualRiskFreeRate: value }),
    setTradingFee: (value) => set({ tradingFee: value }),
    setProbThreshold: (value) => set({ probThreshold: value }),
    setBacktestType: (value) => set({ backtestType: value }),
    setStrategyType: (value) => set({ strategyType: value }),

    addFeature: (feature) => {
      const state = get();
      if (!mandatoryFeatures.includes(feature.feature.toUpperCase())) return;
      const newFeature = { feature: feature.feature.toUpperCase(), period: "" };
      if (!state.selectedFeatures.some(f => f.feature === newFeature.feature && f.period === newFeature.period)) {
        set({ selectedFeatures: [...state.selectedFeatures, newFeature] });
      }
    },

    removeFeature: (featureToRemove) => {
      const state = get();
      if (mandatoryFeatures.includes(featureToRemove.feature.toUpperCase())) return;
      set({
        selectedFeatures: state.selectedFeatures.filter(
          f => f.feature !== featureToRemove.feature || f.period !== featureToRemove.period
        )
      });
    },

    addStock: (stock: string) => {
      set((state) => {
        const updatedStocks = state.selectedStocks.includes(stock.toUpperCase())
          ? state.selectedStocks
          : [...state.selectedStocks, stock.toUpperCase()];
        return { selectedStocks: updatedStocks };
      });
    },

    removeStock: (stock: string) => {
      set((state) => ({
        selectedStocks: state.selectedStocks.filter(s => s !== stock)
      }));
    },

    setIsParametersSelected: (value) => set({ isParametersSelected: value }),
    setIsLoading: (value) => set({ isLoading: value }),
    setLoadingProgress: (value) => set({ loadingProgress: value }),
    setLoadingText: (value) => set({ loadingText: value }),
    setShowResults: (value) => set({ showResults: value }),
    setApiResponse: (value) => set({ apiResponse: value }),

    prefillRecipeData: (data) => {
      const startDate = new Date(data.time_config.start_date);
      const endDate = new Date(data.time_config.end_date);
      set({
        recipeTitle: data.recipe.name,
        selectedStocks: data.recipe.stock_list,
        normalizationMethod: new Set([data.recipe.normalization]),
        startDate,
        endDate,
        predictionHorizon: data.time_config.prediction_horizon.toString(),
        inSampleDays: data.time_config.train_days.toString(),
        outSampleDays: data.time_config.test_days.toString(),
        selectedFeatures: defaultSelectedFeatures
      });
    },

    runRecipe: async () => {
      const state = get();
      const currentBacktest = useBacktestStore.getState().currentBacktest;
      set({ isLoading: true, loadingProgress: 0, loadingText: 'Less than 20 seconds remaining' });
      try {
        const indicators: { [key: string]: number[] } = {};
        state.selectedFeatures.forEach(feature => {
          if (!indicators[feature.feature]) {
            indicators[feature.feature] = [];
          }
          indicators[feature.feature].push(parseInt(feature.period) || 1);
        });

        const hyperparams = useHyperparamsStore.getState().hyperparams;
        const hyperparameters: { [key: string]: any} = {};

        if (Object.keys(hyperparams).length > 0){
          state.selectedAIModels.forEach(model => {
            const modelLower = model.toLowerCase();
            if (hyperparams[modelLower]){
              hyperparameters[modelLower] = {
                parameters:{
                  hyperparams: hyperparams[modelLower]
                }
              };
            }
          });
        }

        const commonPayload = {
          name: state.recipeTitle,
          tickers: state.selectedStocks,
          start_date: state.startDate ? format(state.startDate, 'yyyy-MM-dd') : '',
          end_date: state.endDate ? format(state.endDate, 'yyyy-MM-dd') : '',
          indicators,
          pred_horizon: parseInt(state.predictionHorizon),
          in_sample: parseInt(state.inSampleDays),
          out_of_sample: parseInt(state.outSampleDays),
          norm_method: Array.from(state.normalizationMethod)[0].toLowerCase(),
          enable_pca: (state.isPCAEnabled ? 'Y' : 'N') as "Y" | "N",
          pca_variance: parseFloat(state.pcaVarianceThreshold),
          pca_type: state.pcaMethod.toLowerCase(),
          models_to_run: state.selectedAIModels.length > 0
            ? state.selectedAIModels.map(model => model.toLowerCase())
            : ['xgboost'],
          feature_importance_switch: (state.isFeatureImportanceEnabled ? 'Y' : 'N') as "Y" | "N",
          initial_investment: parseInt(state.initialInvestment),
          annual_risk_free_rate: parseFloat(state.annualRiskFreeRate),
          trading_fee: parseFloat(state.tradingFee),
          prob_threshold: parseFloat(state.probThreshold),
          backtest_type: state.backtestType,
          hyperparameters: Object.keys(hyperparameters).length > 0 ? hyperparameters : undefined,
        };

        if (!currentBacktest || !currentBacktest.recipe || !currentBacktest.recipe.id) {
          set({ loadingProgress: 40 });
          const createResponse = await createRecipe({
            ...commonPayload,
            aggregation_method: "nth_row",
            indicator_comp: "all_rows",
            strategy_type: "Long"
          });
          set({ loadingProgress: 80, loadingText: 'Almost done!' });
          set({ apiResponse: createResponse });
          if (!createResponse.data || !createResponse.data.recipe_id) {
            throw new Error("Recipe creation succeeded but recipe id is missing");
          }
          const recipeId = createResponse.data.recipe_id;
          const backtestResponse = await fetch(`${API_URL}/api/v2/backtest_results/${recipeId}`, {
            headers: {
              'Authorization': `Bearer ${useAuthStore.getState().token}`,
              'Content-Type': 'application/json',
            },
          });
          if (!backtestResponse.ok) {
            throw new Error('Failed to fetch backtest results after recipe creation');
          }
          const backtestData = await backtestResponse.json();
          const normalizedBacktestData = backtestData.data
          useBacktestStore.getState().setCurrentBacktest(normalizedBacktestData);
          set({
            equityCurveData: backtestData.backtest_result?.equity_curve
              ? Object.values(backtestData.backtest_result.equity_curve)
              : [],
            classificationMetricsData: backtestData.backtest_result?.metrics
              ? Object.values(backtestData.backtest_result.metrics)
              : [],
            activityData: backtestData.backtest_result?.activity
              ? Object.values(backtestData.backtest_result.activity)
              : [],
            loadingProgress: 100
          });
          console.log("Reached here successfully", normalizedBacktestData)
        } else {
          const updatedBacktest = useBacktestStore.getState().currentBacktest;
          if (!updatedBacktest || !updatedBacktest.recipe || !updatedBacktest.recipe.id) {
            throw new Error("Recipe id is missing for update");
          }
          const payload: UpdateRecipeRequest = {
            recipe_id: updatedBacktest.recipe.id,
            recipe: {
              ...commonPayload,
              aggregation_method: "nth_row",
              indicator_comp: "all_rows",
              strategy_type: "long"
            }
          };
          const updateResponse = await updateRecipe(payload);
          if (updateResponse.status !== 'success') {
            throw new Error('Failed to update recipe');
          }
          showSuccessToast('Recipe updated successfully');
          const backtestResponse = await fetch(`${API_URL}/api/v2/backtest_results/${updatedBacktest.recipe.id}`, {
            headers: {
              'Authorization': `Bearer ${useAuthStore.getState().token}`,
              'Content-Type': 'application/json',
            },
          });
          if (!backtestResponse.ok) {
            throw new Error('Failed to fetch updated backtest results');
          }
          const backtestData = await backtestResponse.json();

          const transformedData: {
            status: string;
            message: string;
            data: {
              recipe: {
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
              stocks: Record<string, { models: Record<string, any> }>;
              summary: Record<string, any>; 
              feature_importance?: Record<string, any>;
            };
          } = {
            status: 'success',
            message: 'Backtest results retrieved successfully',
            data: {
              recipe: {
                id: updatedBacktest.recipe.id,
                name: state.recipeTitle,
                description: 'Sample description',
                stock_list: state.selectedStocks,
                created_by: useAuthStore.getState().user?.username || 'unknown',
                status: 'created',
                normalization: Array.from(state.normalizationMethod)[0].toLowerCase(),
                created_at: new Date().toISOString(),
                last_edited_at: new Date().toISOString()
              },
              stocks: {},
              summary: {} 
            }
          };

          if (backtestData.data && backtestData.data.backtest_result) {
            const { metrics, summary, equity_curve } = backtestData.data.backtest_result;
            
            if (metrics) {
              Object.keys(metrics).forEach(ticker => {
                transformedData.data.stocks[ticker] = { models: {} };
                
                if (!transformedData.data.summary) {
                  transformedData.data.summary = {};
                }
                transformedData.data.summary[ticker] = { models: {} };
                
                if (metrics[ticker] && metrics[ticker].models) {
                  Object.keys(metrics[ticker].models).forEach(model => {
                    const tickerEquityCurve = equity_curve && equity_curve[ticker] && 
                                              equity_curve[ticker].models && 
                                              equity_curve[ticker].models[model] ? 
                                              equity_curve[ticker].models[model] : 
                                              {
                                                chart_data: {
                                                  dates: [],
                                                  buy_and_hold: { values: [] },
                                                  model: { values: [] }
                                                },
                                                metrics: {
                                                  buy_and_hold: {
                                                    ending_value: 0,
                                                    activity_adjusted_value: 0,
                                                    sharp_ratio: 0
                                                  },
                                                  model: {
                                                    ending_value: 0,
                                                    activity_adjusted_value: 0,
                                                    sharp_ratio: 0
                                                  }
                                                }
                                              };
                    
                    let activityData = {
                      buy_and_hold: {
                        buy_days: 100, 
                        sell_days: 0,
                        dollars_risked: 1000,
                        buy_activity: 100
                      },
                      model: {
                        buy_days: 80,
                        sell_days: 20,
                        dollars_risked: 800,
                        buy_activity: 80
                      }
                    };
                    
                    if (equity_curve && equity_curve[ticker] && 
                        equity_curve[ticker].models && 
                        equity_curve[ticker].models[model] && 
                        equity_curve[ticker].models[model].metrics) {
                        
                      const metricsData = equity_curve[ticker].models[model].metrics;
                      
                      if (metricsData.buy_and_hold && metricsData.model) {
                        const totalDays = equity_curve[ticker].models[model].chart_data?.dates?.length || 0;
                        
                        activityData = {
                          buy_and_hold: {
                            buy_days: totalDays,
                            sell_days: 0,
                            dollars_risked: Math.abs(metricsData.buy_and_hold.ending_value || 1000),
                            buy_activity: 100
                          },
                          model: {
                            buy_days: Math.round(totalDays * 0.8), 
                            sell_days: Math.round(totalDays * 0.2),
                            dollars_risked: Math.abs(metricsData.model.ending_value || 800),
                            buy_activity: 80
                          }
                        };
                      }
                    }
                    
                    transformedData.data.stocks[ticker].models[model] = {
                      metrics: metrics[ticker].models[model],
                      equity_curve: tickerEquityCurve,
                      activity: activityData
                    };
                    
                    if (!transformedData.data.summary[ticker]) {
                      transformedData.data.summary[ticker] = { models: {} };
                    }
                    
                    if (!transformedData.data.summary[ticker].models) {
                      transformedData.data.summary[ticker].models = {};
                    }
                    
                    if (summary && summary[ticker] && summary[ticker].models && summary[ticker].models[model]) {
                      transformedData.data.summary[ticker].models[model] = {
                        accuracy: summary[ticker].models[model].accuracy || 0,
                        model_value: summary[ticker].models[model].model_value || 0,
                        buy_hold_value: summary[ticker].models[model].buy_hold_value || 0
                      };
                    } else {
                      transformedData.data.summary[ticker].models[model] = {
                        accuracy: 0,
                        model_value: 0,
                        buy_hold_value: 0
                      };
                    }
                  });
                }
              });
            }
          }

          // console.log("Original backtest data:", backtestData);
          // console.log("Transformed data for Results component:", transformedData);
          
          // console.log("Summary data for progress table:", transformedData.data.summary);
          
          if (backtestData.data) {
            useBacktestStore.getState().setCurrentBacktest({
              recipe: {
                id: updatedBacktest.recipe.id,
                ...backtestData.data.recipe
              },
              ...backtestData.data
            });
          }
          
          set({
            apiResponse: transformedData,
            loadingProgress: 100
          });
          
          // setTimeout(() => {
          //   set(state => ({ showResults: false }));
          //   setTimeout(() => {
          //     set(state => ({ showResults: true }));
              
          //     // Log the current state after update for verification
          //     console.log("Updated store state:", get());
          //   }, 100);
          // }, 100);
        }
        await new Promise(resolve => setTimeout(resolve, 500));
        set({ isLoading: false, loadingProgress: 0, showResults: true });
      } catch (error : any) {
        console.error('Error running recipe:', error);
        showErrorToast(error.message || "Some error occurred while running this recipe.");
        set({ isLoading: false, loadingProgress: 0, loadingText: error.message ?? "Error occurred while running recipe" });
        throw error;
      }
    },

    resetRecipe: () => {
      set({
        predictionHorizon: '',
        inSampleDays: '',
        outSampleDays: '',
        selectedPeriod: '',
        selectedAIModels: [],
        selectedFeatures: defaultSelectedFeatures,
        isFeatureImportanceEnabled: false,
        selectedStocks: [],
        recipeTitle: '',
        initialInvestment: '1000',
        annualRiskFreeRate: '0',
        tradingFee: '0',
        probThreshold: '0.5',
        backtestType: 'fixed',
        strategyType: 'Long',
        isParametersSelected: false,
      });
    }
  }))
);
