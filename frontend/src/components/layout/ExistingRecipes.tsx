import { API_URL } from "@/config/brand";
import React, { useEffect, useMemo, useState } from "react";
import { ProgressTable } from "../HeroUI/Table/ProgressTable";
import { Button, ButtonGroup } from "../HeroUI/Button/Button";
import EChartsLineChart from "../recharts/LineChart";
// import FeatureImportanceChart from '../charts/FeatureImportanceChart';
import { formatCurrency, formatCurrencyNoDecimals } from "@/utils/formatters";
import { useBacktestStore } from "@/store/backtestStore";
import { useRecipeParameterStore } from "@/store/recipeParameterStore";
import Sidebar from "./Sidebar";
import { Table } from "../HeroUI/Table/Table";
import Image from "next/image";
import BacktestModalExample from "../HeroUI/BacktestModal/BacktestModalExample";
import { useRecipeStore } from "@/store/useRecipeStore";
import {
  updateRecipe,
  type UpdateRecipeRequest,
} from "@/lib/api/backend/update_recipe";
import { format } from "date-fns";
import { Select, SelectItem } from "../HeroUI/Select/Select";
import { useAuthStore } from "@/store/authStore";
import { showErrorToast, showSuccessToast } from "../HeroUI/Toast";
import { downloadOosDataCsv } from "@/lib/api/backend/auth";
import { useHyperparamsStore } from "@/store/hyperparamsStore";
// import { useRouter } from 'next/navigation';
// import CustomSpinner from '../HeroUI/Spinner/Spinner';
import { 
  financialMetricsTableConfig, 
  activityTableConfig, 
  classificationMetricsTableConfig 
} from "@/types/metricsConfig";
import { 
  createTableHeaderWithTooltip, 
  createFinancialMetricsColumns, 
  createActivityColumns, 
  createClassificationMetricsColumns 
} from "@/utils/tableUtils";

const API_BASE_URL = `${API_URL}/api/v2`;

interface ExistingRecipesProps {
  setShowResults: (show: boolean) => void;
}

const ExistingRecipes: React.FC<ExistingRecipesProps> = ({
  setShowResults,
}) => {
  const { currentBacktest, isLoading } = useBacktestStore();
  // const router = useRouter();
  const { setRecipeParameters } = useRecipeParameterStore();
  const { loadFromBacktestResponse } = useHyperparamsStore();
  const [viewMode, setViewMode] = useState<"summary" | "detailed">("summary");
  const [selectedStock, setSelectedStock] = useState<string>("");
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [isDownloadingCsv, setIsDownloadingCsv] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingText, setLoadingText] = useState("");
  const user = useAuthStore((state) => state.user);

  const equityCurveColumns = useMemo(() => 
  createFinancialMetricsColumns(financialMetricsTableConfig),
  []);

  const activityTableColumns = useMemo(() => 
    createActivityColumns(activityTableConfig),
  []);

  const classificationMetricsColumns = useMemo(() => 
    createClassificationMetricsColumns(classificationMetricsTableConfig),
  []);

  const stocks = useMemo(() => {
    if (!currentBacktest?.backtest_result?.equity_curve) return [];
    return Object.keys(currentBacktest.backtest_result.equity_curve);
  }, [currentBacktest]);
  console.log(updateError);
  const summaryData = useMemo(() => {
    if (!currentBacktest?.backtest_result?.equity_curve) return [];
    const stocksToProcess = Object.keys(
      currentBacktest.backtest_result.equity_curve
    );
    return stocksToProcess
      .map((ticker) => {
        const stockData = currentBacktest.backtest_result.equity_curve[ticker];
        if (!stockData?.models) return null;
        const modelsToProcess = Object.keys(stockData.models);
        return modelsToProcess.map((modelName) => {
          const modelData = stockData.models[modelName];
          const metrics =
            currentBacktest.backtest_result?.metrics?.[ticker]?.models?.[
              modelName
            ];
          if (!metrics || !modelData.metrics) return null;
          return {
            id: `${ticker}-${modelName}`,
            ticker,
            model: modelName,
            accuracy: (metrics?.out_of_sample?.accuracy ?? 0) * 100,
            modelValue:
              parseFloat(modelData.metrics?.model?.ending_value.toFixed(2)) ??
              0,
            buyAndHoldValue:
              parseFloat(
                modelData.metrics?.buy_and_hold?.ending_value.toFixed(2)
              ) ?? 0,
          };
        });
      })
      .flat()
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [currentBacktest?.backtest_result]);

  useEffect(() => {
    if (stocks.length > 0) {
      if (!selectedStock || !stocks.includes(selectedStock)) {
        setSelectedStock(stocks[0]);
      }
      const availableModels = currentBacktest?.backtest_result?.equity_curve[
        selectedStock
      ]?.models
        ? Object.keys(
            currentBacktest.backtest_result.equity_curve[selectedStock].models
          )
        : [];
      if (
        availableModels.length > 0 &&
        (!selectedModel || !availableModels.includes(selectedModel))
      ) {
        setSelectedModel(availableModels[0]);
      }
    }
  }, [currentBacktest, selectedStock, selectedModel, stocks]);

  useEffect(() => {
    if (currentBacktest?.backtest_result?.equity_curve) {
      const availableStocks = Object.keys(
        currentBacktest.backtest_result.equity_curve
      );
      if (availableStocks.length > 0) {
        if (!selectedStock || !availableStocks.includes(selectedStock)) {
          const newStock = availableStocks[0];
          setSelectedStock(newStock);
        }
        const stockToUse =
          selectedStock && availableStocks.includes(selectedStock)
            ? selectedStock
            : availableStocks[0];
        const stockData =
          currentBacktest.backtest_result.equity_curve[stockToUse];
        if (stockData?.models) {
          const availableModels = Object.keys(stockData.models);
          if (availableModels.length > 0) {
            if (!selectedModel || !availableModels.includes(selectedModel)) {
              setSelectedModel(availableModels[0]);
            }
          }
        }
      }
    }
  }, [currentBacktest?.backtest_result, selectedStock, selectedModel]);

  useEffect(() => {
    if (currentBacktest) {
      setRecipeParameters(currentBacktest);
      loadFromBacktestResponse(currentBacktest);
    }
  }, [currentBacktest, setRecipeParameters, loadFromBacktestResponse]);

  useEffect(() => {
    if (
      stocks.length > 0 &&
      (!selectedStock || !stocks.includes(selectedStock))
    ) {
      setSelectedStock(stocks[0]);
    }
  }, [stocks, selectedStock]);

  const {
    predictionHorizon,
    inSampleDays,
    outSampleDays,
    normalizationMethod,
    selectedAIModels,
    startDate,
    endDate,
    isPCAEnabled,
    isFeatureImportanceEnabled,
    pcaVarianceThreshold,
    pcaMethod,
    selectedStocks,
    selectedFeatures,
    recipeTitle,
  } = useRecipeStore();


  // const featureImportanceData = [
  //   { name: "Feature A", value: 0.35 },
  //   { name: "Feature B", value: 0.25 },
  //   { name: "Feature C", value: 0.20 },
  //   { name: "Feature D", value: 0.15 },
  //   { name: "Feature E", value: 0.05 }
  // ];

  const handleUpdateRecipe = async () => {
    if (!currentBacktest?.recipe?.id) {
      showErrorToast("Error!", "No recipe ID found");
      return;
    }
    setIsUpdating(true);
    setUpdateError(null);
    setLoadingProgress(0);
    setLoadingText("Updating recipe...");
    const updateProgressInterval = setInterval(() => {
      setLoadingProgress((prev) => {
        const newProgress = prev + (90 - prev) * 0.1;
        return Math.min(newProgress, 90);
      });
      if (loadingProgress < 30) {
        setLoadingText("Updating recipe parameters...");
      } else if (loadingProgress < 60) {
        setLoadingText("Processing data...");
      } else {
        setLoadingText("Generating results...");
      }
    }, 800);
    try {
      const indicators = selectedFeatures.reduce((acc, feature) => {
        const period = feature.period ? parseInt(feature.period) : 1;
        if (acc[feature.feature]) {
          if (!acc[feature.feature].includes(period)) {
            acc[feature.feature].push(period);
            
          }
        } else {
          acc[feature.feature] = [period];
        }
        return acc;
      }, {} as Record<string, number[]>);
      const enable_pca: "Y" | "N" = isPCAEnabled ? "Y" : "N";
      const feature_importance_switch: "Y" | "N" = isFeatureImportanceEnabled
        ? "Y"
        : "N";
      const currentInitialInvestment =
        useRecipeStore.getState().initialInvestment;
      const currentTradingFee = useRecipeStore.getState().tradingFee;
      const currentProbThreshold = useRecipeStore.getState().probThreshold;
      const currentBacktestType = useRecipeStore.getState().backtestType;
      const hyperparams = useHyperparamsStore.getState().hyperparams;
      const hyperparameters: { [key: string]: any} = {};
      if (Object.keys(hyperparams).length > 0){
        Object.entries(hyperparams).forEach(([modelName, modelHyperparams]) =>{
          hyperparameters[modelName] = {
            parameters: {
              hyperparams: modelHyperparams
            }
          }
        })
      }
      const payload: UpdateRecipeRequest = {
        recipe_id: currentBacktest.recipe.id,
        recipe: {
          name: recipeTitle,
          tickers: selectedStocks,
          start_date: startDate ? format(startDate, "yyyy-MM-dd") : "",
          end_date: endDate ? format(endDate, "yyyy-MM-dd") : "",
          indicators,
          pred_horizon: parseInt(predictionHorizon),
          in_sample: parseInt(inSampleDays),
          out_of_sample: parseInt(outSampleDays),
          norm_method: Array.from(normalizationMethod)[0]?.toLowerCase(),
          enable_pca,
          pca_variance: parseFloat(pcaVarianceThreshold),
          pca_type: pcaMethod.toLowerCase(),
          models_to_run: selectedAIModels.map((model) => model.toLowerCase()),
          feature_importance_switch,
          aggregation_method: "nth_row",
          indicator_comp: "all_rows",
          initial_investment: parseFloat(currentInitialInvestment) || 1000,
          annual_risk_free_rate: 0,
          trading_fee: parseFloat(currentTradingFee) || 0,
          prob_threshold: parseFloat(currentProbThreshold) || 0.5,
          backtest_type: currentBacktestType || "fixed",
          strategy_type: "long", 
          hyperparams: Object.keys(hyperparameters).length > 0 ? hyperparameters : undefined,
        },
      };
      if (Object.keys(hyperparams).length > 0) {
        const selectedModelNames = selectedAIModels.map((model) =>
          model.toLowerCase()
        );
        const filteredHyperparams: Record<string, Record<string, any>> = {};
        selectedModelNames.forEach((modelName) => {
          if (hyperparams[modelName]) {
            filteredHyperparams[modelName] = hyperparams[modelName];
          }
        });
        if (Object.keys(filteredHyperparams).length > 0) {
          payload.recipe.hyperparams = filteredHyperparams;
        }
      }
      const updateResponse = await updateRecipe(payload);
      if (updateResponse.status === "success") {
        const backtestResponse = await fetch(
          `${API_BASE_URL}/backtest_results/${currentBacktest.recipe.id}`,
          {
            headers: {
              Authorization: `Bearer ${useAuthStore.getState().token}`,
              "Content-Type": "application/json",
            },
          }
        );
        if (!backtestResponse.ok) {
          throw new Error("Failed to fetch updated backtest results");
        }
        const backtestData = await backtestResponse.json();
        if (backtestData && backtestData.data) {
          const currentSelectedStock = selectedStock;
          const currentSelectedModel = selectedModel;
          const previousBacktest = { ...currentBacktest };
          useBacktestStore.getState().clearBacktest();
          setTimeout(() => {
            useBacktestStore.getState().setCurrentBacktest(backtestData.data);
            setRecipeParameters(backtestData.data);
            loadFromBacktestResponse(backtestData.data);
            const updatedStocks = Object.keys(
              backtestData.data.backtest_result?.equity_curve || {}
            );
            if (updatedStocks.length > 0) {
              const validStock = updatedStocks.includes(currentSelectedStock)
                ? currentSelectedStock
                : updatedStocks[0];
              setSelectedStock(validStock);
              const updatedModels = Object.keys(
                backtestData.data.backtest_result?.equity_curve?.[validStock]
                  ?.models || {}
              );
              const oldModels = Object.keys(
                previousBacktest.backtest_result?.equity_curve?.[validStock]
                  ?.models || {}
              );
              const newlyAdded = updatedModels.filter(
                (m) => !oldModels.includes(m)
              );
              if (newlyAdded.length > 0) {
                setSelectedModel(newlyAdded[0]);
              } else if (updatedModels.includes(currentSelectedModel)) {
                setSelectedModel(currentSelectedModel);
              } else if (updatedModels.length > 0) {
                setSelectedModel(updatedModels[0]);
              }
            }
          }, 100);
        }
        showSuccessToast("Success!", "Recipe updated successfully");
        setLoadingProgress(100);
        setTimeout(() => {
          clearInterval(updateProgressInterval);
          setIsUpdating(false);
        }, 500);
      } else {
        throw new Error("Failed to update recipe");
      }
    } catch (error: any) {
      console.error("Error updating recipe:", error);
      let errorMessage = "Failed to update recipe";
      if (error.response && error.response.data) {
        errorMessage = error.response.data.message || errorMessage;
      } else if (typeof error.message === "string") {
        errorMessage = error.message;
      } else if (typeof error === "object" && error.message) {
        errorMessage = error.message;
      }
      setUpdateError(errorMessage);
      showErrorToast("Error!", errorMessage);
    } finally {
      clearInterval(updateProgressInterval);
      setIsUpdating(false);
    }
  };

  const stockData = useMemo(() => {
    return (
      currentBacktest?.backtest_result?.equity_curve?.[selectedStock] ?? null
    );
  }, [currentBacktest, selectedStock]);

  useEffect(() => {
    if (selectedStock && stockData?.models) {
      const availableModels = Object.keys(stockData.models);
      if (
        availableModels.length > 0 &&
        (!selectedModel || !availableModels.includes(selectedModel))
      ) {
        setSelectedModel(availableModels[0]);
      }
    }
  }, [selectedStock, stockData, selectedModel]);

  const modelData = useMemo(() => {
    return stockData?.models?.[selectedModel] ?? null;
  }, [stockData, selectedModel]);
  const memoizedChartData = useMemo(() => {
    if (!modelData || !modelData.chart_data || !modelData.chart_data.dates)
      return [];
    return modelData.chart_data.dates.map((date: string, index: number) => ({
      date,
      "Buy and Hold": modelData.chart_data.buy_and_hold?.values?.[index] ?? 0,
      "AI Model": modelData.chart_data.model?.values?.[index] ?? 0,
    }));
  }, [modelData]);

  const memoizedLines = useMemo(
    () => [
      { dataKey: "Buy and Hold", stroke: "#535862" },
      { dataKey: "AI Model", stroke: "#535862" },
    ],
    []
  );

  const handleRowClick = (row: {
    id: string;
    ticker: string;
    model: string;
  }) => {
    setSelectedStock(row.ticker);
    setSelectedModel(row.model);
    setViewMode("detailed");
  };

  const handleDownloadCsv = async () => {
    if (!currentBacktest?.recipe?.id) return;
    setIsDownloadingCsv(true);
    try {
      const blob = await downloadOosDataCsv(currentBacktest.recipe.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = `recipe-${currentBacktest.recipe.id}-oos-data.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showSuccessToast("Success!", "CSV data downloaded successfully");
    } catch (error: any) {
      console.error("Error downloading CSV:", error);
      showErrorToast("Error!", error.message || "Failed to download CSV data");
    } finally {
      setIsDownloadingCsv(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        Loading...
      </div>
    );
  }

  if (!currentBacktest) {
    return (
      <div className="flex items-center justify-center h-screen mb-4">
        {/* <CustomSpinner/> */}
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>{" "}
        <span className="text-black ml-1">Loading...</span>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-2 border-t-purple-600 border-purple-200 rounded-full animate-spin"></div>
          <p className="text-gray-600">Loading data...</p>
        </div>
      </div>
    );
  }

  if (stocks.length === 0) {
    return (
      <div className="flex justify-center items-center h-screen text-black text-lg">
        No stocks available in the backtest results
      </div>
    );
  }
  if (!stockData) {
    return (
      <div className="flex justify-center items-center h-screen text-black">
        No data available for selected ticker
      </div>
    );
  }
  if (!modelData) {
    return (
      <div className="flex justify-center items-center h-screen text-black">
        No data available for selected model
      </div>
    );
  }

  const metricsDataCheck =
    currentBacktest?.backtest_result?.metrics?.[selectedStock]?.models?.[
      selectedModel
    ];
  if (!metricsDataCheck) {
    return (
      <div className="flex justify-center items-center h-screen">
        No metrics available
      </div>
    );
  }

  const activityDataCheck =
    currentBacktest?.backtest_result?.activity?.[selectedStock]?.models?.[
      selectedModel
    ];
  if (!activityDataCheck) {
    return (
      <div className="flex justify-center items-center h-screen">
        No activity data available
      </div>
    );
  }

  const equityCurveData = [
    {
      id: 1,
      name: "Ending Value",
      buyAndHold: modelData.metrics?.buy_and_hold?.ending_value
        ? formatCurrency(modelData.metrics.buy_and_hold.ending_value)
        : "N/A",
      model: modelData.metrics?.model?.ending_value
        ? formatCurrency(modelData.metrics.model.ending_value)
        : "N/A",
    },
    {
      id: 2,
      name: "Activity Adjusted Value",
      buyAndHold: modelData.metrics?.buy_and_hold?.activity_adjusted_value
        ? formatCurrency(modelData.metrics.buy_and_hold.activity_adjusted_value)
        : "N/A",
      model: modelData.metrics?.model?.activity_adjusted_value
        ? formatCurrency(modelData.metrics.model.activity_adjusted_value)
        : "N/A",
    },
    {
      id: 3,
      name: "Sharpe Ratio",
      buyAndHold:
        modelData.metrics?.buy_and_hold?.sharp_ratio?.toFixed(2) ?? "N/A",
      model: modelData.metrics?.model?.sharp_ratio?.toFixed(2) ?? "N/A",
    },
  ];

  const classificationMetricsData = [
    {
      id: 1,
      name: "Accuracy",
      inSample:
        metricsDataCheck?.in_sample?.accuracy != null
          ? `${(metricsDataCheck.in_sample.accuracy * 100).toFixed(1)}%`
          : "N/A",
      outSample:
        metricsDataCheck?.out_of_sample?.accuracy != null
          ? `${(metricsDataCheck.out_of_sample.accuracy * 100).toFixed(1)}%`
          : "N/A",
    },
    {
      id: 2,
      name: "Recall",
      inSample:
        metricsDataCheck?.in_sample?.recall != null
          ? `${(metricsDataCheck.in_sample.recall * 100).toFixed(1)}%`
          : "N/A",
      outSample:
        metricsDataCheck?.out_of_sample?.recall != null
          ? `${(metricsDataCheck.out_of_sample.recall * 100).toFixed(1)}%`
          : "N/A",
    },
    {
      id: 5,
      name: "Precision",
      inSample:
        metricsDataCheck?.in_sample?.precision != null
          ? `${(metricsDataCheck.in_sample.precision * 100).toFixed(1)}%`
          : "N/A",
      outSample:
        metricsDataCheck?.out_of_sample?.precision != null
          ? `${(metricsDataCheck.out_of_sample.precision * 100).toFixed(1)}%`
          : "N/A",
    },
    {
      id: 3,
      name: "F1 Score",
      inSample:
        metricsDataCheck?.in_sample?.f1_score != null
          ? `${(metricsDataCheck.in_sample.f1_score * 100).toFixed(1)}%`
          : "N/A",
      outSample:
        metricsDataCheck?.out_of_sample?.f1_score != null
          ? `${(metricsDataCheck.out_of_sample.f1_score * 100).toFixed(1)}%`
          : "N/A",
    },
    {
      id: 4,
      name: "AUC-ROC",
      inSample:
        metricsDataCheck?.in_sample?.auc_roc != null
          ? `${(metricsDataCheck.in_sample.auc_roc * 100).toFixed(1)}%`
          : "N/A",
      outSample:
        metricsDataCheck?.out_of_sample?.auc_roc != null
          ? `${(metricsDataCheck.out_of_sample.auc_roc * 100).toFixed(1)}%`
          : "N/A",
    },
  ];

  const activityTableData = [
    {
      id: 1,
      name: "Buy Days",
      buyAndHold: activityDataCheck?.buy_and_hold?.buy_days ?? "N/A",
      model: activityDataCheck?.model?.buy_days ?? "N/A",
    },
    {
      id: 2,
      name: "Sell Days",
      buyAndHold: activityDataCheck?.buy_and_hold?.sell_days ?? "N/A",
      model: activityDataCheck?.model?.sell_days ?? "N/A",
    },
    {
      id: 3,
      name: "Dollars Risked",
      buyAndHold: activityDataCheck?.buy_and_hold?.dollars_risked
        ? formatCurrencyNoDecimals(
            activityDataCheck.buy_and_hold.dollars_risked
          )
        : "N/A",
      model: activityDataCheck?.model?.dollars_risked
        ? formatCurrencyNoDecimals(activityDataCheck.model.dollars_risked)
        : "N/A",
    },
    {
      id: 4,
      name: "Buy Activity",
      buyAndHold: activityDataCheck?.buy_and_hold?.buy_activity
        ? `${activityDataCheck.buy_and_hold.buy_activity.toFixed(1)}%`
        : "N/A",
      model: activityDataCheck?.model?.buy_activity
        ? `${activityDataCheck.model.buy_activity.toFixed(1)}%`
        : "N/A",
    },
  ];

  return (
    <>
      {/* <div className="flex justify-between items-center mb-6">
        <button 
          onClick={() => setShowResults(false)}
          className="flex items-center text-gray-600 hover:text-gray-900"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
          Back to Recipes
        </button>
      </div> */}

      <div className="relative min-h-[calc(100vh-64px)] flex flex-col lg:flex-row overflow-x-hidden">
        <Sidebar
          isOpen={true}
          showResults={true}
          setShowResults={setShowResults}
          isExistingRecipe={true}
          // handleRowClick={handleRowClick}
        />

        <div className="flex-1 p-6 min-w-0">
          <div className="flex ml-4 gap-3">
            {isUpdating ? (
              <div className="mb-4 w-full">
                <div className="text-base sm:text-lg text-gray-500 mb-2">
                  {loadingText}
                </div>
                <div className="h-2 w-full bg-[#F4F4F5] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#4F378A] rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${loadingProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <>
                <Button
                  variant="solid"
                  className="flex items-center justify-center gap-2 bg-[#4F378A] text-white px-4 py-2 sm:px-5 sm:py-3 transition-colors mb-4 mt-14 group w-full h-13 sm:w-auto hover:bg-[#4F378A]"
                  onPress={handleUpdateRecipe}
                >
                  <Image
                    src="/images/button/startContent.png"
                    alt="Run"
                    width={24}
                    height={24}
                    className="invert brightness-0"
                  />
                  <span className="font-medium">Run</span>
                </Button>
                {user && currentBacktest?.recipe?.id && (
                  <Button
                    variant="bordered"
                    className={`flex items-center justify-center gap-2 border-2 border-gray-300 text-[#4F378B] h-full px-4 py-2 sm:px-5 sm:py-3 mb-4 mt-14 group w-full sm:w-auto transition-colors ${
                      isDownloadingCsv
                        ? "bg-gray-100 cursor-not-allowed"
                        : "hover:bg-gray-50"
                    }`}
                    onPress={handleDownloadCsv}
                    disabled={isDownloadingCsv}
                  >
                    {isDownloadingCsv ? (
                      <div className="h-6 w-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" y2="3" x2="12" />
                      </svg>
                    )}
                    <span className="font-medium">
                      {isDownloadingCsv ? "Downloading..." : "Raw CSV"}
                    </span>
                  </Button>
                )}
              </>
            )}
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6 ml-4 mt-[2rem]">
            Results
          </h2>

          <div className="grid grid-cols-[1fr_2fr_1fr_1fr] gap-2 mb-4 w-[95%] ml-4">
              <div className="bg-gray-100 rounded-tr-[10px] rounded-br-[10px] rounded-tl-[10px] rounded-bl-[10px] flex items-center justify-center h-16 mt-2.5 w-[105%]">
              <ButtonGroup className="w-full h-full flex overflow-hidden p-[0.12rem] ">
                <Button
                  onPress={() => setViewMode("summary")}
                  variant="flat"
                  className={`w-1/2 h-full flex items-center justify-center text-sm transition-all duration-200
              ${
                viewMode === "summary"
                  ? "bg-white text-gray-900 font-semibold shadow-sm border border-gray-200"
                  : "bg-transparent text-gray-700 hover:text-gray-900"
              } first:rounded-l-md 
            `}
                >
                  Summary
                </Button>
                <Button
                  onPress={() => setViewMode("detailed")}
                  variant="flat"
                  className={`w-1/2 h-full flex items-center justify-center text-sm transition-all duration-200
              ${
                viewMode === "detailed"
                  ? "bg-white text-gray-900 font-semibold shadow-sm border border-gray-200"
                  : "bg-transparent text-gray-700 hover:text-gray-900"
              } first:rounded-l-lg last:rounded-r-lg
            `}
                >
                  Detailed
                </Button>
              </ButtonGroup>
            </div>
            <div style={{ width: "100%", height: "100%" }}>
              <BacktestModalExample currentBacktest={currentBacktest} />
            </div>
            {viewMode !== "summary" && (
              <div className="rounded-lg p-2 ml-[-1rem]">
                <Select
                  label="Ticker"
                  size="lg"
                  selectedKeys={selectedStock ? [selectedStock] : []}
                  placeholder="Select Ticker"
                  selectionMode="single"
                  disallowEmptySelection={true}
                  onChange={(e) => {
                    const newStock = e.target.value;
                    setSelectedStock(newStock);
                    if (
                      currentBacktest?.backtest_result?.equity_curve[newStock]
                        ?.models
                    ) {
                      const models = Object.keys(
                        currentBacktest.backtest_result.equity_curve[newStock]
                          .models
                      );
                      if (models.length > 0) {
                        setSelectedModel(models[0]);
                      }
                    }
                  }}
                  className="text-sm text-gray-400 border-none w-full focus:outline-none"
                >
                  {stocks.map((stock) => (
                    <SelectItem
                      key={stock}
                      value={stock}
                      className="text-gray-600"
                    >
                      {stock}
                    </SelectItem>
                  ))}
                </Select>
              </div>
            )}
            {viewMode !== "summary" && (
              <div className="rounded-lg p-2">
                <Select
                  size="lg"
                  label="AI Model"
                  selectedKeys={selectedModel ? [selectedModel] : []}
                  placeholder="Select AI Model"
                  selectionMode="single"
                  disallowEmptySelection={true}
                  onChange={(e) => {
                    setSelectedModel(e.target.value);
                  }}
                  className="text-sm text-gray-400 border-none w-full focus:outline-none"
                >
                  {Object.keys(stockData.models).map((model) => (
                    <SelectItem
                      key={model}
                      value={model}
                      className="text-gray-600"
                    >
                      {model}
                    </SelectItem>
                  ))}
                </Select>
              </div>
            )}
          </div>
          {viewMode === "summary" ? (
            <div className="bg-white rounded-lg mt-6 p-4 w-[97%] ">
              <ProgressTable data={summaryData} onRowClick={handleRowClick} />
            </div>
          ) : (
            <>
              <div className="bg-white rounded-lg mt-10 mb-4">
                <div className="relative w-[97%] h-[400px] px-4">
                  <EChartsLineChart
                    data={memoizedChartData}
                    xAxisKey="date"
                    lines={memoizedLines}
                    height={400}
                  />
                </div>
              </div>
              <div className="bg-white rounded-lg ml-4 mt-6 mb-6 w-[95%]">
                <Table
                  topContent={
                    createTableHeaderWithTooltip(financialMetricsTableConfig)
                  }
                  columns={equityCurveColumns}
                  data={equityCurveData}
                  renderCell={(item, columnKey) => {
                    if (columnKey === 'name') {
                      const colDef = equityCurveColumns.find(c => c.key === 'name');
                      if (colDef?.renderCell) {
                        return colDef.renderCell(item);
                      }
                      return String(item.name);
                    }
                    const raw = (item as Record<string, unknown>)[columnKey];
                    return raw != null ? String(raw) : '-';
                  }}
                  variant="striped"
                  className="text-black bg-white rounded-lg"
                />
              </div>
              <div className="bg-white rounded-lg ml-4 mt-6 mb-6 w-[95%]">
                <Table
                  topContent={
                    createTableHeaderWithTooltip(activityTableConfig)
                  }
                  columns={activityTableColumns}
                  data={activityTableData}
                  renderCell={(item, columnKey) => {
                    if (columnKey === 'name') {
                      const colDef = activityTableColumns.find(c => c.key === 'name');
                      if (colDef?.renderCell) {
                        return colDef.renderCell(item);
                      }
                      return String(item.name);
                    }
                    const raw = (item as Record<string, unknown>)[columnKey];
                    return raw != null ? String(raw) : '-';
                  }}
                  variant="striped"
                  className="text-black bg-white rounded-lg"
                />
              </div>
              <div className="bg-white rounded-lg ml-4 mt-6 mb-6 w-[95%]">
                <Table
                  topContent={
                    createTableHeaderWithTooltip(classificationMetricsTableConfig)
                  }
                  columns={classificationMetricsColumns}
                  data={classificationMetricsData}
                  renderCell={(item, columnKey) => {
                    if (columnKey === 'name') {
                      const colDef = classificationMetricsColumns.find(c => c.key === 'name');
                      if (colDef?.renderCell) {
                        return colDef.renderCell(item);
                      }
                      return String(item.name);
                    }
                    const raw = (item as Record<string, unknown>)[columnKey];
                    return raw != null ? String(raw) : '-';
                  }}
                  variant="striped"
                  className="text-black bg-white rounded-lg"
                />
              </div>
              {/* {featureImportanceData.length > 0 && (
                <div className="bg-white rounded-lg ml-1 mt-4 mb-6 w-[97%] p-4">
                  <FeatureImportanceChart data={featureImportanceData} height="400px" />
                </div>
              )} */}
            </>
          )}
        </div>
      </div>
    </>
  );
};
export default ExistingRecipes;