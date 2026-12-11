import { API_URL } from "@/config/brand";
import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { DatePicker } from "../HeroUI/DatePicker/DatePicker";
import { Select, SelectItem } from "../HeroUI/Select/Select";
import { Input } from "../HeroUI/Input/Input";
import { Autocomplete, SearchItem } from "../HeroUI/Autocomplete";
import ModelHyperparamsModal from "../HeroUI/Modal/ModelHyperparamsModal";
import { useRecipeStore } from "@/store/useRecipeStore";
import { useRouter } from "next/navigation";
import { getAvailableStocks } from "@/lib/api/backend/get_available_stocks";
import { getTechnicalIndicators } from "@/lib/api/backend/get_technical_indicators";
import { getNormalizationMethods } from "@/lib/api/backend/get_normalization_methods";
import { getAvailableModels } from "@/lib/api/backend/get_available_models";
import { useBacktestStore } from "@/store/backtestStore";
import { CalendarDate, DateValue } from "@internationalized/date";
import {
  updateRecipe,
  type UpdateRecipeRequest,
} from "@/lib/api/backend/update_recipe";
import type { ReactNode } from "react";
import { useRecipeParameterStore } from "@/store/recipeParameterStore";
import { mandatoryFeatures } from "@/store/useRecipeStore";
import { useAuthStore } from "@/store/authStore";
import { checkRecipeName } from "@/lib/api/backend/check_recipe_name";
import { showErrorToast, showSuccessToast } from "../HeroUI/Toast";
import { CustomTooltip } from "@/components/HeroUI/Tooltip";
import { tickerItems } from "@/components/HeroUI/Tooltip/items/tickers";
import { enterAiModelItems } from "@/components/HeroUI/Tooltip/items/enterAiModel";
import { trainAndTestPeriodItems } from "@/components/HeroUI/Tooltip/items/trainAndTestPeriod";
import { dateRangeItems } from "@/components/HeroUI/Tooltip/items/dateRange";
import { featureItems } from "@/components/HeroUI/Tooltip/items/features";
import { timeDetailsItems } from "@/components/HeroUI/Tooltip/items/timeDetails";
import { normalizationMethodItems } from "@/components/HeroUI/Tooltip/items/normalizationMethod";
import { pcaParametersItems } from "@/components/HeroUI/Tooltip/items/pcaParameters";
import { visualizationsItems } from "@/components/HeroUI/Tooltip/items/visualizations";
import { Button } from "../HeroUI/Button";

const API_BASE_URL = `${API_URL}/api/v2`;

interface SidebarProps {
  onParametersComplete?: (parameters: {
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
    selectedStocks: string[];
  }) => void;
  isOpen?: boolean;
  showResults?: boolean;
  setShowResults?: (show: boolean) => void;
  isExistingRecipe?: boolean;
  isCreateRecipePage?: boolean;
  isParametersSelected?: boolean;
  initialRecipeName?: string | null;
  onRunRecipe?: () => void;
}

const Sidebar = ({
  onParametersComplete,
  isOpen = false,
  showResults = false,
  setShowResults,
  isExistingRecipe = false,
  isCreateRecipePage = false,
  isParametersSelected = false,
  initialRecipeName = null,
  onRunRecipe,
}: SidebarProps): ReactNode => {
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(340);
  const [isResizing, setIsResizing] = useState(false);

  const [recipeTitleError, setRecipeTitleError] = useState(false);
  const [recipeTitleErrorMessage, setRecipeTitleErrorMessage] = useState("");
  const [recipeTitleSuccessMessage, setRecipeTitleSuccessMessage] =
    useState("");
  const [isCheckingRecipeTitle, setIsCheckingRecipeTitle] = useState(false);
  const recipeNameTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [inputErrors, setInputErrors] = useState({
    predictionHorizon: "",
    inSampleDays: "",
    outSampleDays: "",
    selectedPeriod: "",
    pcaVarianceThreshold: "",
  });
  const [tickerStatus, setTickerStatus] = useState<
    "initial" | "selected" | "warning"
  >("initial");
  const { currentBacktest } = useBacktestStore();
  const recipeParameters = useRecipeParameterStore(
    (state) => state.recipeParameters
  );
  const [isModelHyperparamsModalOpen, setIsModelHyperparamsModalOpen] =
    useState(false);
  const [startDateValue, setStartDateValue] = useState<DateValue | null>(null);
  const [endDateValue, setEndDateValue] = useState<DateValue | null>(null);
  const [selectedModelForParams, setSelectedModelForParams] = useState<
    string | null
  >(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [, setStartDateValueConverted] = useState<Date | null>(null);
  const [, setEndDateValueConverted] = useState<Date | null>(null);
  const [availableStocks, setAvailableStocks] = useState<SearchItem[]>([]);
  const [isLoadingStocks, setIsLoadingStocks] = useState(false);
  const [technicalIndicators, setTechnicalIndicators] = useState<
    { name: string; indicators: string[] }[]
  >([]);
  const [isLoadingIndicators, setIsLoadingIndicators] = useState(false);
  const [normalizationMethods, setNormalizationMethods] = useState<
    {
      id: string;
      name: string;
      description: string;
      scaler: string;
      default?: boolean;
    }[]
  >([]);
  const [isLoadingNormalization, setIsLoadingNormalization] = useState(false);
  const [availableModels, setAvailableModels] = useState<
    { id: string; name: string; type: string; description: string }[]
  >([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  const {
    timeGranularity,
    setTimeGranularity,
    predictionHorizon,
    setPredictionHorizon,
    inSampleDays,
    setInSampleDays,
    outSampleDays,
    setOutSampleDays,
    selectedFeature,
    setSelectedFeature,
    selectedPeriod,
    setSelectedPeriod,
    normalizationMethod,
    setNormalizationMethod,
    selectedAIModels,
    setSelectedAIModels,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    isPCAEnabled,
    setIsPCAEnabled,
    isFeatureImportanceEnabled,
    setIsFeatureImportanceEnabled,
    pcaVarianceThreshold,
    setPcaVarianceThreshold,
    pcaMethod,
    setPcaMethod,
    selectedStocks,
    setSelectedStocks,
    selectedFeatures,
    setSelectedFeatures,
    recipeTitle,
    setRecipeTitle,
  } = useRecipeStore();

  const convertToDateValue = (dateString: string | null) => {
    if (!dateString) return null;
    const [year, month, day] = dateString
      .split("-")
      .map((part) => parseInt(part, 10));
    return new CalendarDate(year, month, day);
  };

  useEffect(() => {
    if (isCreateRecipePage) {
      const setDefaults = () => {
        setPredictionHorizon("3");
        setInSampleDays("20");
        setOutSampleDays("2");
        const today = new Date();
        const yesterday = new CalendarDate(
          today.getFullYear(),
          today.getMonth() + 1,
          today.getDate() - 1
        );
        setEndDateValue(yesterday);
        const twoYearsAgo = new Date();
        twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
        const twoYearsAgoDate = new CalendarDate(
          twoYearsAgo.getFullYear(),
          twoYearsAgo.getMonth() + 1,
          twoYearsAgo.getDate()
        );
        setStartDateValue(twoYearsAgoDate);
      };
      setDefaults();
    }
    if (initialRecipeName && isCreateRecipePage) {
      setRecipeTitle(initialRecipeName);
    }
  }, [isCreateRecipePage, initialRecipeName]);

  useEffect(() => {
    if (currentBacktest?.recipe?.time_config) {
      const { start_date, end_date } = currentBacktest.recipe.time_config;
      setStartDateValue(convertToDateValue(start_date));
      setEndDateValue(convertToDateValue(end_date));
    }
  }, [currentBacktest]);
  const today = new CalendarDate(
    new Date().getFullYear(),
    new Date().getMonth() + 1,
    new Date().getDate()
  );

  const updateStartDate = (newDate: DateValue | null) => {
    if (
      newDate &&
      newDate instanceof CalendarDate &&
      newDate.compare(today) > 0
    ) {
      return;
    }
    setStartDateValue(newDate);
  };

  const updateEndDate = (newDate: DateValue | null) => {
    if (
      newDate &&
      newDate instanceof CalendarDate &&
      newDate.compare(today) > 0
    ) {
      return;
    }
    setEndDateValue(newDate);
  };

  const validateDates = () => {
    const today = new CalendarDate(
      new Date().getFullYear(),
      new Date().getMonth() + 1,
      new Date().getDate()
    );

    if (
      startDateValue &&
      endDateValue &&
      startDateValue.compare(endDateValue) > 0
    ) {
      setDateError("Start date cannot be later than the end date.");
      return;
    }

    if (startDateValue && startDateValue.compare(today) > 0) {
      setDateError("Start date cannot be in the future.");
      return;
    }

    if (endDateValue && endDateValue.compare(today) > 0) {
      setDateError("End date cannot be in the future.");
      return;
    }
    setDateError(null);
  };

  useEffect(() => {
    const fetchStocks = async () => {
      setIsLoadingStocks(true);
      try {
        const response = await getAvailableStocks();
        if (response.status === "success" && response.data.categories) {
          const stocks = response.data.categories.map((stock) => ({
            label: stock.name,
            key: stock.name,
            description: "",
          }));
          setAvailableStocks(stocks);
        }
      } catch (error) {
        console.error("Error fetching stocks:", error);
      } finally {
        setIsLoadingStocks(false);
      }
    };

    fetchStocks();
  }, []);

  useEffect(() => {
    const fetchTechnicalIndicators = async () => {
      setIsLoadingIndicators(true);
      try {
        const response = await getTechnicalIndicators();
        if (response.status === "success" && response.data.categories) {
          setTechnicalIndicators(response.data.categories);
        }
      } catch (error) {
        console.error("Error fetching technical indicators:", error);
      } finally {
        setIsLoadingIndicators(false);
      }
    };
    fetchTechnicalIndicators();
  }, []);

  useEffect(() => {
    const fetchNormalizationMethods = async () => {
      setIsLoadingNormalization(true);
      try {
        const response = await getNormalizationMethods();
        if (response.status === "success" && response.data.methods) {
          setNormalizationMethods(response.data.methods);
          const defaultMethod = response.data.methods.find(
            (method) => method.default
          );
          if (defaultMethod) {
            setNormalizationMethod(new Set([defaultMethod.id]));
          }
        }
      } catch (error) {
        console.error("Error fetching normalization methods:", error);
      } finally {
        setIsLoadingNormalization(false);
      }
    };

    fetchNormalizationMethods();
  }, []);

  useEffect(() => {
    const fetchAvailableModels = async () => {
      setIsLoadingModels(true);
      try {
        const response = await getAvailableModels();
        if (response.status === "success" && response.data.models) {
          const safeModels = response?.data.models.filter(
            (name) => name.id !== "lstm"
          );
          setAvailableModels(safeModels);
        }
      } catch (error) {
        console.error("Error fetching available models:", error);
      } finally {
        setIsLoadingModels(false);
      }
    };
    fetchAvailableModels();
  }, []);

  useEffect(() => {
    if (startDateValue) {
      const date = new Date(
        startDateValue.year,
        startDateValue.month - 1,
        startDateValue.day,
        12,
        0,
        0
      );
      setStartDateValueConverted(date);
      setStartDate(date);
    } else {
      setStartDateValueConverted(null);
      setStartDate(null);
    }
  }, [startDateValue, setStartDate]);

  useEffect(() => {
    if (endDateValue) {
      const date = new Date(
        endDateValue.year,
        endDateValue.month - 1,
        endDateValue.day,
        12,
        0,
        0
      );
      setEndDateValueConverted(date);
      setEndDate(date);
    } else {
      setEndDateValueConverted(null);
      setEndDate(null);
    }
  }, [endDateValue, setEndDate]);

  useEffect(() => {
    if (recipeParameters && isExistingRecipe) {
      setRecipeTitle(recipeParameters.name);
      setSelectedStocks(recipeParameters.stock_list);
      if (
        recipeParameters.stock_list &&
        recipeParameters.stock_list.length > 0
      ) {
        setTickerStatus("selected");
      }
      if (normalizationMethods.length > 0) {
        const matchingMethod = normalizationMethods.find(
          (method) =>
            method.id.toLowerCase() ===
              recipeParameters.normalization.toLowerCase() ||
            method.name.toLowerCase() ===
              recipeParameters.normalization.toLowerCase()
        );
        if (matchingMethod) {
          setNormalizationMethod(new Set([matchingMethod.id]));
        } else {
          console.warn(
            `Normalization method '${recipeParameters.normalization}' not found in available methods`
          );
          const defaultMethod = normalizationMethods.find(
            (method) => method.default
          );
          if (defaultMethod) {
            setNormalizationMethod(new Set([defaultMethod.id]));
            console.log(
              "Falling back to default normalization method:",
              defaultMethod.id
            );
          }
        }
      }
      if (recipeParameters.start_date) {
        const [year, month, day] = recipeParameters.start_date
          .split("-")
          .map((part) => parseInt(part, 10));
        const startDate = new Date(year, month - 1, day, 12, 0, 0);
        setStartDate(startDate);
        setStartDateValue(new CalendarDate(year, month, day));
      }
      if (recipeParameters.end_date) {
        const [year, month, day] = recipeParameters.end_date
          .split("-")
          .map((part) => parseInt(part, 10));
        const endDate = new Date(year, month - 1, day, 12, 0, 0);
        setEndDate(endDate);
        setEndDateValue(new CalendarDate(year, month, day));
      }
      setPredictionHorizon(recipeParameters.prediction_horizon.toString());
      setInSampleDays(recipeParameters.train_days.toString());
      setOutSampleDays(recipeParameters.test_days.toString());
      if (recipeParameters?.selected_features) {
        const features: { feature: string; period: string }[] = [];
        Object.entries(recipeParameters.selected_features).forEach(
          ([feature, periods]) => {
            if (!Array.isArray(periods) || periods.length === 0) {
              features.push({ feature, period: "" });
            } else {
              periods.forEach((period) => {
                features.push({ feature, period: period.toString() });
              });
            }
          }
        );
        setSelectedFeatures(features);
      } else {
        setSelectedFeatures([]);
      }
      setSelectedAIModels(recipeParameters.models_to_run);
    }
  }, [recipeParameters, isExistingRecipe, normalizationMethods]);

  const addFeature = () => {
    if (selectedFeature !== "Select Feature") {
      const isMandatoryFeature = mandatoryFeatures.includes(selectedFeature);
      if (
        isMandatoryFeature ||
        (!isMandatoryFeature && selectedPeriod !== "")
      ) {
        const newFeature = {
          feature: selectedFeature,
          period: isMandatoryFeature ? "" : selectedPeriod,
        };
        const isDuplicate = selectedFeatures.some(
          (f) =>
            f.feature === newFeature.feature &&
            (isMandatoryFeature || f.period === newFeature.period)
        );
        const mandatoryFeatureExists =
          isMandatoryFeature &&
          selectedFeatures.some((f) => f.feature === newFeature.feature);
        if (!isDuplicate && !mandatoryFeatureExists) {
          const updatedFeatures = [...selectedFeatures, newFeature];
          setSelectedFeatures(updatedFeatures);
          setSelectedFeature("Select Feature");
          setSelectedPeriod("");
        }
      }
    }
  };

  const removeFeature = (featureToRemove: {
    feature: string;
    period: string;
  }) => {
    setSelectedFeatures(
      selectedFeatures.filter(
        (f) =>
          f.feature !== featureToRemove.feature ||
          f.period !== featureToRemove.period
      )
    );
  };
  const startResizing = useCallback((e: React.MouseEvent) => {
    setIsResizing(true);
    e.preventDefault();
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = useCallback(
    (e: MouseEvent) => {
      if (isResizing && !isModelHyperparamsModalOpen && !isCollapsed) {
        const newWidth = e.clientX;
        if (newWidth >= 300 && newWidth <= 600) {
          setSidebarWidth(newWidth);
        }
      }
    },
    [isResizing, isModelHyperparamsModalOpen, isCollapsed]
  );

  useEffect(() => {
    window.addEventListener("mousemove", resize);
    window.addEventListener("mouseup", stopResizing);
    return () => {
      window.removeEventListener("mousemove", resize);
      window.removeEventListener("mouseup", stopResizing);
    };
  }, [resize, stopResizing]);

  useEffect(() => {
    const areParametersComplete =
      timeGranularity &&
      predictionHorizon &&
      inSampleDays &&
      outSampleDays &&
      selectedAIModels.length > 0 &&
      startDate &&
      endDate &&
      selectedStocks.length > 0 &&
      selectedFeatures.length > 0 &&
      normalizationMethod.size > 0 &&
      recipeTitle &&
      !dateError;
    if (areParametersComplete && onParametersComplete) {
      const parameters = {
        timeGranularity,
        predictionHorizon,
        inSampleDays,
        outSampleDays,
        selectedAIModels,
        startDate,
        endDate,
        isPCAEnabled,
        pcaVarianceThreshold,
        pcaMethod,
        selectedFeature,
        selectedPeriod,
        normalizationMethod,
        selectedStocks,
      };
      onParametersComplete(parameters);
    }
  }, [
    timeGranularity,
    predictionHorizon,
    inSampleDays,
    outSampleDays,
    selectedAIModels,
    startDate,
    endDate,
    isPCAEnabled,
    pcaVarianceThreshold,
    pcaMethod,
    selectedFeature,
    selectedPeriod,
    normalizationMethod,
    onParametersComplete,
    selectedStocks,
    selectedFeatures,
    recipeTitle,
    dateError,
  ]);

  useEffect(() => {
    if (selectedModelForParams !== null || isModelHyperparamsModalOpen) {
      document.body.style.overflow = "hidden";
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [selectedModelForParams, isModelHyperparamsModalOpen]);

  useEffect(() => {
    if (selectedModelForParams !== null || isModelHyperparamsModalOpen) {
      const prevIsCollapsed = isCollapsed;
      if (isCollapsed) {
        setIsCollapsed(false);
      }
      return () => {
        if (prevIsCollapsed !== isCollapsed) {
          setIsCollapsed(prevIsCollapsed);
        }
      };
    }
  }, [selectedModelForParams, isModelHyperparamsModalOpen, isCollapsed]);

  // const handleHomeClick = () => {
  //   if (setShowResults) {
  //     setShowResults(false);
  //   }
  //   router.push('/');
  // };

  const handleExportParameters = () => {
    const parameters = {
      "Time Granularity": timeGranularity,
      "Prediction Horizon": predictionHorizon,
      "In Sample Days": inSampleDays,
      "Out Sample Days": outSampleDays,
      "Normalization Method": Array.from(normalizationMethod).join(", "),
      "Selected AI Models": `"${selectedAIModels.join(", ")}"`,
      "Start Date": startDate?.toISOString(),
      "End Date": endDate?.toISOString(),
      "PCA Enabled": isPCAEnabled,
      "PCA Variance Threshold": pcaVarianceThreshold,
      "PCA Method": pcaMethod,
      "Selected Stocks": `"${selectedStocks.join(", ")}"`,
      "Selected Features": `"${selectedFeatures
        .map((feature) => `${feature.feature} (${feature.period})`)
        .join(", ")}"`,
      "Recipe Title": recipeTitle,
    };

    const csvContent = Object.entries(parameters)
      .map(([key, value]) => {
        const formattedValue = Array.isArray(value) ? value.join(", ") : value;
        return `${key},${formattedValue}`;
      })
      .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${recipeTitle || "recipe"}_parameters.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  const [autocompleteColor, setAutocompleteColor] = useState<
    "default" | "primary" | "secondary" | "success" | "warning" | "danger"
  >("default");
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const handleUpdateRecipe = async () => {
    if (!currentBacktest?.recipe?.id) {
      setUpdateError("No recipe ID found");
      showErrorToast("Error!", "No recipe ID found");
      return;
    }
    setIsUpdating(true);
    setUpdateError(null);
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
      const payload: UpdateRecipeRequest = {
        recipe_id: currentBacktest.recipe.id,
        recipe: {
          name: recipeTitle,
          tickers: selectedStocks,
          start_date: startDate
            ? `${startDate.getFullYear()}-${String(
                startDate.getMonth() + 1
              ).padStart(2, "0")}-${String(startDate.getDate()).padStart(
                2,
                "0"
              )}`
            : "",
          end_date: endDate
            ? `${endDate.getFullYear()}-${String(
                endDate.getMonth() + 1
              ).padStart(2, "0")}-${String(endDate.getDate()).padStart(2, "0")}`
            : "",
          indicators,
          pred_horizon: parseInt(predictionHorizon),
          in_sample: parseInt(inSampleDays),
          out_of_sample: parseInt(outSampleDays),
          norm_method:
            Array.from(normalizationMethod)[0]?.toLowerCase() || "minmax",
          enable_pca,
          pca_variance: parseFloat(pcaVarianceThreshold),
          pca_type: pcaMethod.toLowerCase(),
          models_to_run: selectedAIModels.map((model) => model.toLowerCase()),
          feature_importance_switch,
          aggregation_method: "nth_row",
          indicator_comp: "all_rows",
          initial_investment: 1000,
          annual_risk_free_rate: 0,
          trading_fee: 0,
          prob_threshold: 0.5,
        },
      };
      const updateResponse = await updateRecipe(payload);
      if (updateResponse.status === "success") {
        const backtestResponse = await fetch(
          `${API_BASE_URL}/backtest_results/${currentBacktest.recipe.id}`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${useAuthStore.getState().token}`,
            },
          }
        );
        if (!backtestResponse.ok) {
          throw new Error("Failed to fetch updated backtest results");
        }
        const newBacktest = await backtestResponse.json();
        const backtestData = newBacktest.data;
        const transformedMetrics: {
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
        } = {};

        const transformedActivity: {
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
        } = {};

        const transformedEquityCurve: {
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
        } = {};
        if (backtestData.backtest_result.metrics) {
          Object.entries(backtestData.backtest_result.metrics).forEach(
            ([ticker, tickerData]: [string, any]) => {
              transformedMetrics[ticker] = { models: {} };
              transformedActivity[ticker] = { models: {} };
              transformedEquityCurve[ticker] = { models: {} };
              if (tickerData.models) {
                Object.entries(tickerData.models).forEach(
                  ([model, modelData]: [string, any]) => {
                    if (modelData.metrics) {
                      transformedMetrics[ticker].models[model] = {
                        in_sample: modelData.metrics.in_sample,
                        out_of_sample: modelData.metrics.out_of_sample,
                      };
                    }
                    if (modelData.activity) {
                      transformedActivity[ticker].models[model] = {
                        buy_and_hold: modelData.activity.buy_and_hold,
                        model: modelData.activity.model,
                      };
                    }
                    if (modelData.equity_curve) {
                      transformedEquityCurve[ticker].models[model] = {
                        metrics: {
                          buy_and_hold: {
                            ending_value: 0,
                            activity_adjusted_value: 0,
                            sharp_ratio: 0,
                            ...modelData.equity_curve.metrics?.buy_and_hold,
                          },
                          model: {
                            ending_value: 0,
                            activity_adjusted_value: 0,
                            sharp_ratio: 0,
                            ...modelData.equity_curve.metrics?.model,
                          },
                        },
                        chart_data: {
                          dates: modelData.equity_curve.dates || [],
                          buy_and_hold: modelData.equity_curve.buy_and_hold || {
                            name: "",
                            values: [],
                          },
                          model: modelData.equity_curve.model || {
                            name: "",
                            values: [],
                          },
                        },
                      };
                    }
                  }
                );
              }
            }
          );
        }

        const transformedBacktestResult = {
          id:
            backtestData.backtest_result.id?.toString() ||
            currentBacktest.recipe.id,
          recipe_id: currentBacktest.recipe.id,
          run_at: new Date().toISOString(),
          metrics: transformedMetrics,
          activity: transformedActivity,
          equity_curve: transformedEquityCurve,
          latest_predictions:
            backtestData.backtest_result.latest_predictions || {},
          latest_probabilities:
            backtestData.backtest_result.latest_probabilities || {},
          latest_date: backtestData.backtest_result.latest_date,
          total_runtime: backtestData.backtest_result.total_runtime,
          trading_parameters: backtestData.backtest_result
            .trading_parameters || {
            initial_investment: 1000,
            trading_fee: 0,
            prob_threshold: 0.5,
            backtest_type: "compounded",
            strategy_type: "Long",
          },
        };
        currentBacktest.backtest_result = transformedBacktestResult;
        if (setShowResults) {
          setShowResults(true);
        }
        showSuccessToast("Success", "Recipe updated successfully");
      } else {
        throw new Error("Failed to update recipe");
      }
    } catch (error) {
      console.error("Error updating recipe:", error);
      setUpdateError(
        error instanceof Error ? error.message : "Failed to update recipe"
      );
      showErrorToast("Error!", "Failed to update recipe");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEditModel = (modelName: string) => {
    setSelectedModelForParams(modelName);
    setIsModelHyperparamsModalOpen(true);
  };

  const handleCloseModelModal = () => {
    setSelectedModelForParams(null);
    setIsModelHyperparamsModalOpen(false);
  };

  const handleHomeClick = () => {
    if (setShowResults) {
      setShowResults(false);
    }
    router.push("/");
  };

  const handleRemoveModel = (modelName: string) => {
    setSelectedAIModels(
      selectedAIModels.filter((model) => model !== modelName)
    );
    handleCloseModelModal();
  };

  return (
    <div className="mt-0.5">
      <ModelHyperparamsModal
        isOpen={!!selectedModelForParams}
        onClose={handleCloseModelModal}
        modelName={selectedModelForParams || ""}
        onSave={(hyperparameters) => {
          console.log(
            "Model hyperparameters:",
            selectedModelForParams,
            hyperparameters
          );
          setSelectedModelForParams(null);
        }}
        onRemove={handleRemoveModel}
      />

      {isCollapsed && !isModelHyperparamsModalOpen && (
        <div
          onClick={() => setIsCollapsed(false)}
          className="fixed top-20 left-7 z-30 w-auto bg-white text-black rounded-r-lg shadow-[0_6px_10px_-2px_rgba(0,0,0,0.2)] cursor-pointer flex items-center justify-center py-3 px-4 mt-[2rem]"
        >
          <div className="flex items-center gap-3">
            <Image
              src="/images/sidebar/home-2.svg"
              alt="Expand Sidebar"
              width={24}
              height={24}
              onClick={handleHomeClick}
              className="cursor-pointer"
            />
            <span className="text-lg font-medium mr-2">{recipeTitle}</span>

            <Image
              src="/images/sidebar/right.svg"
              alt="Expand Sidebar"
              width={32}
              height={32}
              className="rotate-180"
            />
          </div>
        </div>
      )}

      <div
        className={`
          fixed lg:relative
          inset-y-0 left-0
          ${isCollapsed ? "w-0" : `w-[${sidebarWidth}px]`} 
          transform transition-all duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          bg-white
          shadow-lg lg:shadow-none
          z-40
          h-full
          border-r border-[#EBEAED]
          overflow-hidden
          ${isResizing ? "select-none" : ""}
        `}
        style={{ width: isCollapsed ? 0 : sidebarWidth }}
      >
        {!isCollapsed && (
          <div
            className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-[#A1A0A3] transition-colors"
            onMouseDown={startResizing}
          />
        )}
        <div
          className={`flex items-center ${
            !isCollapsed ? "justify-between" : ""
          } p-4 mb-2`}
        >
          <Image
            src="/images/sidebar/home-2.svg"
            alt="Toggle Sidebar"
            width={24}
            height={24}
            onClick={handleHomeClick}
            className="cursor-pointer"
          />
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="flex items-center justify-center hover:bg-gray-50 rounded-lg transition-colors p-1"
          >
            <Image
              src="/images/sidebar/right.svg"
              alt="Toggle Sidebar"
              width={24}
              height={24}
              className={`transition-transform duration-300 size-8 ${
                !isCollapsed ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
        <div className="my-2 border-t border-gray-200 -mx-4 mb-[1.25rem]"></div>
        <div className="px-3 mt-2 w-full">
          <div className="flex items-center gap-1 mb-1 w-full">
            <div
              className={`flex items-center ${
                !isCollapsed ? "justify-between" : ""
              }`}
            >
              {!isCollapsed && (
                <div className="space-y-4 ml-2">
                  <div className="relative">
                  <Input
                    required
                    value={recipeTitle}
                    onChange={(e) => {
                      const newTitle = e.target.value;
                      setRecipeTitle(newTitle);
                      setRecipeTitleSuccessMessage("");
                      setRecipeTitleError(false);
                      setRecipeTitleErrorMessage("");
                      if (newTitle.trim() === "") {
                        setRecipeTitleError(true);
                        setRecipeTitleErrorMessage("Recipe title is required");
                      } else if (isCreateRecipePage) {
                        setIsCheckingRecipeTitle(true);
                        if (recipeNameTimeoutRef.current)
                          clearTimeout(recipeNameTimeoutRef.current);
                        recipeNameTimeoutRef.current = setTimeout(async () => {
                          try {
                            const res = await checkRecipeName(newTitle);
                            if (res.exists) {
                              setRecipeTitleError(true);
                              setRecipeTitleErrorMessage(res.message);
                              setRecipeTitleSuccessMessage("");
                            } else {
                              setRecipeTitleError(false);
                              setRecipeTitleErrorMessage("");
                              setRecipeTitleSuccessMessage(res.message);
                            }
                          } catch {
                          } finally {
                            setIsCheckingRecipeTitle(false);
                          }
                        }, 500);
                      }
                    }}
                    placeholder={recipeTitleError ? "Enter Recipe Name" : "Untitled"}
                    isInvalid={recipeTitleError}
                    errorMessage={recipeTitleErrorMessage}
                    description={
                      isCheckingRecipeTitle
                        ? "Checking recipe name..."
                        : recipeTitleSuccessMessage && !recipeTitleError
                        ? recipeTitleSuccessMessage
                        : undefined
                    }
                    endContent={
                      <Image
                        src="/images/sidebar/downArrow.svg"
                        alt="Toggle collapse"
                        width={10}
                        height={12}
                        className="cursor-pointer"
                        onClick={() => {
                          /* toggle collapse logic */
                        }}
                      />
                    }
                    size="lg"
                    color={recipeTitleError ? "danger" : "default"}
                    variant={recipeTitleError ? "bordered" : "flat"}
                    className="bg-[#F3F3F3] hover:bg-[#EDEDED] w-full px-3 py-2 "
                  />
                  </div>
                  
                </div>
              )}
            </div>
          </div>
          <div className="border-t border-gray-200 -mx-4 mt-[1.25rem]"></div>
        </div>
        <div
          className={`${isCollapsed ? "hidden" : "block"} ${
            showResults
              ? "h-[calc(100vh-)] overflow-y-hidden overflow-x-hidden custom-scrollbar pl-[1.563rem] pr-[1.563rem] results-sidebar"
              : "h-[calc(100vh-100px)] overflow-y-auto overflow-x-hidden custom-scrollbar pl-[1.563rem] pr-[1.563rem]"
          }`}
        >
          <div className="relative">
            <div className="flex items-center gap-1 mt-[1.25rem] ">
              {/* <Image
                src={
                  tickerStatus === "initial"
                    ? "/images/sidebar/InitialState.svg"
                    : tickerStatus === "selected"
                    ? "/images/sidebar/DoneState.svg"
                    : "/images/sidebar/WarningState.svg"
                }
                alt="Stock"
                width={26}
                height={16}
                className=""
              /> */}
              <span className="text-black font-semibold text-lg">Tickers</span>
              <CustomTooltip items={tickerItems} color="secondary">
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={26}
                  height={16}
                  className="opacity-50 hover:opacity-100"
                />
              </CustomTooltip>
            </div>
            <div className="space-y-2 mt-[0.875rem]">
              <Autocomplete
                isVirtualized
                // label="Select Stocks"
                placeholder="Search item..."
                items={availableStocks}
                selectedItems={selectedStocks.map((stock) => ({
                  label: stock,
                  key: stock,
                  description: "",
                }))}
                onSelectionChange={(items) => {
                  setSelectedStocks(items.map((item) => item.key));
                  setAutocompleteColor(items.length > 0 ? "default" : "danger");
                  if (items.length > 0) {
                    setTickerStatus("selected");
                  } else {
                    if (isExistingRecipe || tickerStatus === "selected") {
                      setTickerStatus("warning");
                    } else {
                      setTickerStatus("initial");
                    }
                  }
                }}
                color={autocompleteColor}
                isLoading={isLoadingStocks}
                className="w-full mb-[1.25rem] text-gray-600"
              />
            </div>
            <div className="border-t border-gray-200 -mx-6"></div>
          </div>
          <div className="mb-2 mt-[1.25rem]">
            <div className="flex items-center gap-1 mb-1">
              <span className="text-lg text-black font-semibold ">
                Time Details
              </span>
              <CustomTooltip items={timeDetailsItems}>
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={26}
                  height={16}
                  className="opacity-50 hover:opacity-100"
                />
              </CustomTooltip>
            </div>
            <div className="space-y-2 mt-[0.875rem]">
              <div className="relative mb-[0.875rem]">
                <Select
                  // isRequired
                  label="Time Granularity"
                  className="w-full text-gray-600 text-lg "
                  selectedKeys={[timeGranularity]}
                  onChange={(e) => setTimeGranularity(e.target.value || "Day")}
                >
                  <SelectItem
                    className="text-gray-600 text-lg"
                    key="Day"
                    value="Day"
                  >
                    Day
                  </SelectItem>
                  {/* <SelectItem className="text-gray-600 text-lg" key="Hour" value="Hour">Hour</SelectItem> */}
                </Select>
              </div>
              <div className="relative">
                <div className="relative">
                  <Input
                    // isRequired
                    type="text"
                    placeholder="For eg. 3"
                    label="Prediction Horizon"
                    className="w-full text-sm"
                    value={predictionHorizon}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === "" || /^\d+$/.test(value)) {
                        setPredictionHorizon(value);
                        if (!value) {
                          setInputErrors((prev) => ({
                            ...prev,
                            predictionHorizon: "Prediction horizon is required",
                          }));
                        } else if (
                          isNaN(Number(value)) ||
                          Number(value) < 1 ||
                          Number(value) > 365
                        ) {
                          setInputErrors((prev) => ({
                            ...prev,
                            predictionHorizon:
                              "Please enter a value between 1 and 365",
                          }));
                        } else {
                          setInputErrors((prev) => ({
                            ...prev,
                            predictionHorizon: "",
                          }));
                        }
                      }
                    }}
                    onWheel={(e) => e.currentTarget.blur()}
                    isInvalid={!!inputErrors.predictionHorizon}
                    errorMessage={inputErrors.predictionHorizon}
                  />
                </div>
              </div>
            </div>
            <div className="my-2 mt-[1.25rem] border-t border-gray-200 -mx-6"></div>
          </div>
          <div className="mb-2 mt-[1.25rem]">
            <div className="flex items-center gap-1">
              <span className="text-lg text-black font-semibold">
                Date Range
              </span>
              <CustomTooltip items={dateRangeItems}>
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={26}
                  height={16}
                  className="opacity-70 hover:opacity-100"
                />
              </CustomTooltip>
            </div>
            <div className="space-y-2 mt-[0.875rem]">
              <div className="relative mb-[0.875rem]">
                <DatePicker
                  disableAnimation
                  showMonthAndYearPickers
                  value={startDateValue}
                  onChange={(newDate) => {
                    updateStartDate(newDate);
                  }}
                  onBlur={validateDates}
                  label="Start Date"
                  isInvalid={!!dateError}
                  errorMessage={dateError}
                />
              </div>
              <div className="relative">
                <DatePicker
                  disableAnimation
                  showMonthAndYearPickers
                  value={endDateValue}
                  onChange={(newDate) => {
                    updateEndDate(newDate);
                  }}
                  onBlur={validateDates}
                  label="End Date"
                  isInvalid={!!dateError}
                  errorMessage={dateError}
                />
              </div>
            </div>
            <div className="my-2 mt-[1.25rem] border-t border-gray-200 -mx-6"></div>
          </div>
          <div className="mb-2 mt-[1.25rem]">
            <div className="flex items-center gap-1 mb-[0.875rem]">
              <span className="text-lg text-black font-semibold">
                Walkforward Validation
              </span>
              <CustomTooltip items={trainAndTestPeriodItems}>
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={26}
                  height={16}
                  className="opacity-50 hover:opacity-100"
                />
              </CustomTooltip>
            </div>
            <div className="space-y-4 mt-[0.875rem]">
              <div className="relative ">
                <Input
                  type="text"
                  placeholder="For eg. 30"
                  label="In-Sample"
                  // classNames={{ label: "text-sm text-gray-500", input: "text-gray-600" }}
                  value={inSampleDays}
                  onChange={(e) => {
                    const value = e.target.value;
                    setInSampleDays(value);
                    if (!value) {
                      setInputErrors((prev) => ({
                        ...prev,
                        inSampleDays: "In-Sample is required",
                      }));
                    } else if (isNaN(Number(value)) || Number(value) < 1) {
                      setInputErrors((prev) => ({
                        ...prev,
                        inSampleDays: "Please enter a valid positive number",
                      }));
                    } else {
                      setInputErrors((prev) => ({ ...prev, inSampleDays: "" }));
                    }
                  }}
                  isInvalid={!!inputErrors.inSampleDays}
                  errorMessage={inputErrors.inSampleDays}
                />
              </div>
              <div className="relative mt-[0.875rem]">
                <Input
                  type="text"
                  placeholder="For eg. 1"
                  label="Out-of-Sample"
                  // classNames={{ label: "text-sm text-gray-600", input: "text-gray-600" }}
                  value={outSampleDays}
                  onChange={(e) => {
                    const value = e.target.value;
                    setOutSampleDays(value);
                    if (!value) {
                      setInputErrors((prev) => ({
                        ...prev,
                        outSampleDays: "Test period is required",
                      }));
                    } else if (isNaN(Number(value)) || Number(value) < 1) {
                      setInputErrors((prev) => ({
                        ...prev,
                        outSampleDays: "Please enter a valid positive number",
                      }));
                    } else {
                      setInputErrors((prev) => ({
                        ...prev,
                        outSampleDays: "",
                      }));
                    }
                  }}
                  isInvalid={!!inputErrors.outSampleDays}
                  errorMessage={inputErrors.outSampleDays}
                />
              </div>
            </div>
            <div className="my-2 mt-[1.25rem] border-t border-gray-200 -mx-6"></div>
          </div>
          <div className="mt-[1.25rem]">
            <div className="flex items-center gap-1">
              <span className=" text-black text-lg font-semibold">
                Features
              </span>
              <CustomTooltip items={featureItems}>
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={26}
                  height={16}
                  className="opacity-50 hover:opacity-100"
                />
              </CustomTooltip>
            </div>
            <div className="space-y-2 mt-[0.875rem]">
              <div className="relative mb-[0.875rem]">
                <Select
                  // isRequired
                  label="Feature"
                  className="w-full text-gray-600 text-lg"
                  selectedKeys={[selectedFeature]}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value) {
                      setSelectedFeature(value);
                    }
                    if (mandatoryFeatures.includes(value)) {
                      setInputErrors((prev) => ({
                        ...prev,
                        selectedPeriod: "",
                      }));
                    }
                  }}
                >
                  <SelectItem
                    className="text-gray-600 text-lg"
                    key="Select Feature"
                    value=""
                  >
                    Select Feature
                  </SelectItem>
                  {isLoadingIndicators ? (
                    <SelectItem
                      className="text-gray-600 text-lg"
                      key="loading"
                      value=""
                    >
                      Loading...
                    </SelectItem>
                  ) : (
                    <>
                      {technicalIndicators.length > 0 ? (
                        technicalIndicators.map((indicator) => (
                          <SelectItem
                            className="text-gray-600 text-lg"
                            key={indicator.name}
                            value={indicator.name}
                          >
                            {indicator.name.toUpperCase()}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem
                          className="text-gray-600 text-lg"
                          key="no-indicators"
                          value=""
                        >
                          No Indicators Available
                        </SelectItem>
                      )}
                    </>
                  )}
                </Select>
              </div>
              {selectedFeature !== "Select Feature" &&
                !mandatoryFeatures.includes(selectedFeature) && (
                  <div className="relative">
                    <div className="relative">
                      <Input
                        type="text"
                        label="Period"
                        placeholder="Select Number of Days"
                        value={selectedPeriod}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === "" || /^\d+$/.test(value)) {
                            setSelectedPeriod(value);

                            if (value === "") {
                              setInputErrors((prev) => ({
                                ...prev,
                                selectedPeriod: "Period is required",
                              }));
                            } else {
                              const num = parseInt(value, 10);
                              if (num < 2 || num > 200) {
                                setInputErrors((prev) => ({
                                  ...prev,
                                  selectedPeriod:
                                    "Period must be between 2 and 200",
                                }));
                              } else {
                                setInputErrors((prev) => ({
                                  ...prev,
                                  selectedPeriod: "",
                                }));
                              }
                            }
                          }
                        }}
                        onBlur={() => {
                          if (selectedPeriod !== "") {
                            let num = parseInt(selectedPeriod, 10);
                            if (isNaN(num)) {
                              setSelectedPeriod("");
                            } else {
                              if (num < 2) num = 2;
                              if (num > 200) num = 200;
                              setSelectedPeriod(num.toString());
                            }
                          }
                        }}
                        onWheel={(e) => e.currentTarget.blur()}
                        className="w-full"
                        isInvalid={!!inputErrors.selectedPeriod}
                        errorMessage={inputErrors.selectedPeriod}
                      />
                    </div>
                  </div>
                )}
              <Button
                variant="ghost"
                color="secondary"
                className={`w-full h-full p-3 rounded-lg text-lg font-medium hover:text-white transition-colors duration-300 ${
                  selectedFeature === "Select Feature" ||
                  (!mandatoryFeatures.includes(selectedFeature) &&
                    selectedPeriod === "")
                    ? "opacity-50 cursor-not-allowed"
                    : ""
                }`}
                onPress={addFeature}
                disabled={
                  selectedFeature === "Select Feature" ||
                  (!mandatoryFeatures.includes(selectedFeature) &&
                    selectedPeriod === "")
                }
              >
                + Add Feature
              </Button>
              {selectedFeatures.length > 0 && (
                <div className="flex flex-wrap gap-3 mt-[0.875rem]">
                  {selectedFeatures.map((feature, index) => (
                    <div
                      key={`${feature.feature}-${feature.period}-${index}`}
                      className="group inline-flex items-center bg-gray-100 px-2 py-1 rounded-lg text-sm hover:bg-[#DCCCEC] cursor-pointer"
                    >
                      <span className="mr-1 text-black">
                        {feature.feature}
                        {!mandatoryFeatures.includes(feature.feature) &&
                          feature.period &&
                          ` ${feature.period}`}
                      </span>
                      <Image
                        src="/images/sidebar/cross.svg"
                        alt="Remove"
                        width={12}
                        height={12}
                        className="opacity-50 group-hover:invert group-hover:opacity-100 cursor-pointer"
                        onClick={() => removeFeature(feature)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="my-2 mt-[1.25rem] border-t border-gray-200 -mx-6"></div>
          </div>
          <div className="mt-[1.25rem]">
            <div className="flex items-center gap-1">
              <span className=" text-black text-lg font-semibold">
                Normalization Method
              </span>
              <CustomTooltip items={normalizationMethodItems}>
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={26}
                  height={16}
                  className="opacity-50 hover:opacity-100"
                />
              </CustomTooltip>
            </div>
            <div className="space-y-2 mt-[0.875rem]">
              <div className="relative">
                <Select
                  label="Normalization Method"
                  placeholder="Select normalization method"
                  // selectionMode="multiple"
                  selectedKeys={Array.from(normalizationMethod)}
                  className="w-full text-gray-600 text-lg"
                  onChange={(e) => {
                    const value = new Set(e.target.value.split(","));
                    setNormalizationMethod(value);
                  }}
                >
                  {isLoadingNormalization ? (
                    <SelectItem
                      className="text-gray-600 text-lg"
                      key="loading"
                      value=""
                    >
                      Loading...
                    </SelectItem>
                  ) : (
                    <>
                      {normalizationMethods.map((method) => (
                        <SelectItem
                          key={method.id}
                          value={method.id}
                          className="text-gray-600 text-lg"
                          // description={method.description}
                        >
                          {method.name}
                        </SelectItem>
                      ))}
                    </>
                  )}
                </Select>
              </div>
            </div>
            <div className="my-2 mt-[1.25rem] border-t border-gray-200 -mx-6"></div>
          </div>
          <div className="mt-[1.25rem]">
            <div className="flex items-center gap-1">
              <span className="text-black text-lg font-semibold">
                PCA Parameters
              </span>
              <CustomTooltip items={pcaParametersItems}>
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={26}
                  height={16}
                  className="opacity-50 hover:opacity-100"
                />
              </CustomTooltip>
            </div>
            <div className="space-y-2 overflow-hidden transition-all duration-300 ease-in-out mt-[0.875rem]">
              <div className="relative flex items-center gap-2">
                <button
                  onClick={() => setIsPCAEnabled(!isPCAEnabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 ${
                    isPCAEnabled ? "bg-[#4ade80]" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${
                      isPCAEnabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
                <span className="text-sm text-gray-600">PCA</span>
              </div>
              {isPCAEnabled && (
                <div className="space-y-2">
                  <div className="relative">
                    <Input
                      type="number"
                      placeholder="0.4"
                      label="PCA Variance Threshold"
                      min="0"
                      max="1"
                      step="0.1"
                      className="w-full"
                      value={pcaVarianceThreshold}
                      onChange={(e) => setPcaVarianceThreshold(e.target.value)}
                    />
                  </div>
                  <div className="relative mt-[0.875rem]">
                    <Select
                      placeholder="For eg. Linear"
                      label="Method"
                      className="w-full text-gray-600 text-lg"
                      selectedKeys={[pcaMethod]}
                      onChange={(e) => setPcaMethod(e.target.value)}
                    >
                      <SelectItem
                        className="text-gray-600 text-lg"
                        key="linear"
                        value="linear"
                      >
                        Linear
                      </SelectItem>
                      <SelectItem
                        className="text-gray-600 text-lg"
                        key="nonlinear"
                        value="nonlinear"
                      >
                        Non-Linear
                      </SelectItem>
                    </Select>
                  </div>
                </div>
              )}
            </div>
            <div className="my-2 mt-[1.25rem] border-t border-gray-200 -mx-6"></div>
          </div>
          <div className="mt-[1.25rem] group">
            <div className="flex items-center gap-1">
              <span className="text-lg text-black font-semibold">
                Visualizations
              </span>
              <CustomTooltip items={visualizationsItems}>
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={26}
                  height={16}
                  className="opacity-50 hover:opacity-100"
                />
              </CustomTooltip>
            </div>
            <div className="mt-[0.875rem] space-y-2 overflow-hidden transition-all duration-300 ease-in-out">
              <div className="relative flex items-center  gap-2">
                <button
                  disabled
                  title="Coming Soon!"
                  onClick={() =>
                    setIsFeatureImportanceEnabled(!isFeatureImportanceEnabled)
                  }
                  className={`relative cursor-not-allowed inline-flex h-6 w-11  items-center rounded-full transition-colors duration-300 ${
                    isFeatureImportanceEnabled ? "bg-[#4ade80]" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${
                      isFeatureImportanceEnabled
                        ? "translate-x-6"
                        : "translate-x-1"
                    }`}
                  />
                </button>
                <span className="text-sm text-gray-600">
                  Feature Importance
                </span>
              </div>
            </div>
            <div className="my-2 mt-[1.25rem] border-t border-gray-200 -mx-6"></div>
          </div>
          <div className="mt-[1.25rem]">
            <div className="flex items-center gap-1">
              <span className="text-lg text-black font-semibold">AI Model</span>
              <CustomTooltip items={enterAiModelItems}>
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={26}
                  height={16}
                  className="opacity-50 hover:opacity-100"
                />
              </CustomTooltip>
            </div>
            <div className="relative mt-[0.875rem] mb-2 ">
              <Select
                label="Enter AI Model"
                selectionMode="multiple"
                // placeholder='xgboost'
                className="w-full text-gray-600 text-lg"
                selectedKeys={selectedAIModels}
                onChange={(e) => {
                  const values = e.target.value.split(",").filter(Boolean);
                  setSelectedAIModels(values);
                }}
              >
                {isLoadingModels ? (
                  <SelectItem
                    className="text-gray-600 text-lg"
                    key="loading"
                    value=""
                  >
                    Loading...
                  </SelectItem>
                ) : (
                  availableModels.map((model) => (
                    <SelectItem
                      key={model.id}
                      value={model.id}
                      className="text-gray-600 text-lg"
                      // description={model.description}
                    >
                      {model.name}
                    </SelectItem>
                  ))
                )}
              </Select>
            </div>
            {selectedAIModels.length > 0 && (
              <div className="flex flex-wrap gap-2 ">
                {selectedAIModels.map((model, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-md px-3 py-2 mb-2 cursor-pointer bg-[#F2EAFA] hover:bg-[#DCCCEC]"
                    onClick={() => handleEditModel(model)}
                  >
                    <span className="text-black text-semibold mr-2">
                      {model}
                    </span>
                    <div className="flex items-center space-x-2">
                      <Image
                        src="/images/sidebar/edit-2.svg"
                        alt="Deselect"
                        width={12}
                        height={12}
                        className="opacity-70 group-hover:opacity-100 cursor-pointer"
                        // onClick={(e) => handleDeselectModel(model, e)}
                        onClick={() => handleEditModel(model)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div
              className={`mt-[1.25rem] ${
                isExistingRecipe || isCreateRecipePage ? "" : "mb-[5rem]"
              }`}
            >
              <Button
                onPress={handleExportParameters}
                variant="ghost"
                color="secondary"
                className="w-full mt-1 p-3 text-[#6E56CF] border border-2 rounded-lg text-lg font-medium transition-colors duration-300 h-full group"
                startContent={
                  <Image
                    src="/images/sidebar/Export.svg"
                    alt="Run"
                    width={24}
                    height={24}
                    className="group-hover:invert group-hover:color-[#fff]"
                  />
                }
              >
                Export Parameters to CSV
              </Button>
            </div>
            {isCreateRecipePage && (
              <button
                className={`flex items-center justify-center gap-2 ${
                  isParametersSelected
                    ? "bg-[#4F378A] text-white "
                    : "bg-[#D9D9D9]"
                } text-black rounded-lg  transition-colors  mb-[5rem] mt-[1.5rem] w-full p-3 group w-full`}
                onClick={isParametersSelected ? onRunRecipe : undefined}
                disabled={!isParametersSelected}
              >
                <Image
                  src="/images/button/startContent.png"
                  alt="Run"
                  width={24}
                  height={24}
                  className={`${
                    isParametersSelected
                      ? "invert brightness-0 group-hover:invert-[1]"
                      : ""
                  }`}
                />
                <span className="text-lg">Run</span>
              </button>
            )}
          </div>
          {isExistingRecipe && (
            <div className="mt-4 pb-[5rem]">
              <Button
                variant="solid"
                color="secondary"
                startContent={
                  <Image
                    src="/images/button/startContent.png"
                    alt="Run"
                    width={24}
                    height={24}
                    className="invert"
                  />
                }
                onPress={handleUpdateRecipe}
                disabled={isUpdating}
                className={`w-full group h-full p-3 rounded-lg text-lg font-medium transition-colors duration-300 ${
                  isUpdating ? "bg-gray-400 cursor-not-allowed" : ""
                }`}
              >
                {isUpdating ? "Updating Recipe..." : "Run"}
              </Button>
              {updateError && (
                <p className="mt-2 text-red-500 text-sm">{updateError}</p>
              )}
            </div>
          )}
        </div>
        <style jsx>{`
          .custom-scrollbar::-webkit-scrollbar {
            width: 6px;
          }

          .custom-scrollbar::-webkit-scrollbar-track {
            background: #f1f1f1;
            border-radius: 10px;
          }

          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: #888;
            border-radius: 10px;
          }

          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: #555;
          }
        `}</style>
      </div>
    </div>
  );
};
export default Sidebar;
