'use client';
import { API_URL } from "@/config/brand";

import { useState, useEffect, useRef, Suspense } from 'react';
import Image from 'next/image';
import Sidebar from '../../components/layout/Sidebar';
import Results from '../../components/layout/Results';
import LoadingState from '@/components/layout/LoadingState';
import { useRecipeStore } from '@/store/useRecipeStore';
import { useBacktestStore } from '@/store/backtestStore';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { showSuccessToast, showErrorToast } from '@/components/HeroUI/Toast';
import { downloadOosDataCsv } from '@/lib/api/backend/auth';
import { Button } from '@/components/HeroUI/Button/Button';

interface RecipeParameters {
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
}

interface EstimateResponse {
  status: string;
  estimated_runtime_seconds: number;
  estimated_runtime: string;
  details: {
    num_stocks: number;
    num_models: number;
    day_diff: number;
  };
}

function CreateRecipeContent() {
  const [isParametersSelected, setIsParametersSelected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [initialRecipeName, setInitialRecipeName] = useState<string | null>(null);
  const [isDownloadingCsv, setIsDownloadingCsv] = useState(false);
  const searchParams = useSearchParams();

  const [, setEstimatedRuntime] = useState<string | null>(null);
  const [estimatedRuntimeSeconds, setEstimatedRuntimeSeconds] = useState<number | null>(null);
  const [lastEstimateParams, setLastEstimateParams] = useState<{
    stocks: string[];
    models: string[];
    startDate: string;
    endDate: string;
  } | null>(null);
  const runButtonRef = useRef<HTMLButtonElement>(null);

  const { resetRecipe, runRecipe } = useRecipeStore();
  const currentBacktest = useBacktestStore((state) => state.currentBacktest);
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const router = useRouter();

  const formatRuntime = (totalSeconds: number): string => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.round(totalSeconds % 60);
    const minuteLabel = minutes === 1 ? 'minute' : 'minutes';
    const secondLabel = seconds === 1 ? 'second' : 'seconds';
    let runtimeString = '';

    if (minutes > 0) {
      runtimeString += `${minutes} ${minuteLabel}`;
    }
    if (seconds > 0) {
      runtimeString += (minutes > 0 ? ' ' : '') + `${seconds} ${secondLabel}`;
    }
    if (!runtimeString) {
      runtimeString = '0 seconds';
    }
    return runtimeString;
  };
  const fetchRuntimeEstimate = async (parameters: RecipeParameters) => {
    if (!parameters.selectedStocks?.length ||
      !parameters.selectedAIModels?.length ||
      !parameters.startDate ||
      !parameters.endDate) {
      return;
    }

    const startDate = parameters.startDate.toISOString().split('T')[0];
    const endDate = parameters.endDate.toISOString().split('T')[0];

    const paramsKey = {
      stocks: parameters.selectedStocks,
      models: parameters.selectedAIModels,
      startDate,
      endDate
    };

    if (lastEstimateParams &&
      JSON.stringify(lastEstimateParams) === JSON.stringify(paramsKey)) {
      return;
    }

    const payload = {
      stock_list: parameters.selectedStocks,
      model_ids: Array(parameters.selectedAIModels.length).fill(1),
      time_config: {
        start_date: startDate,
        end_date: endDate
      }
    };

    try {
      const response = await fetch(`${API_URL}/estimate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Error fetching runtime estimate: ${response.status}`);
      }

      const data: EstimateResponse = await response.json();

      if (data.status === 'success') {
        setEstimatedRuntime(formatRuntime(data.estimated_runtime_seconds));
        setEstimatedRuntimeSeconds(data.estimated_runtime_seconds);
        setLastEstimateParams(paramsKey);
        console.log('Estimated runtime:', data.estimated_runtime);
        console.log(estimatedRuntimeSeconds)
      }
    } catch (error) {
      console.error('Error fetching runtime estimate:', error);
    }
  };

  useEffect(() => {
    resetRecipe();
    
    const nameParam = searchParams.get('name');
    if (nameParam) {
      setInitialRecipeName(nameParam);
    }
  }, [resetRecipe, searchParams]);

  useEffect(() => {
    setIsLoading(false);
    setLoadingProgress(0);
    setLoadingText('');
    setShowResults(false);
    return () => {
      useBacktestStore.getState().clearBacktest();
    };

  }, []);

  const handleSidebarParametersComplete = (parameters: RecipeParameters) => {
    const hasSelectedParameters = Object.values(parameters).some(
      (value) => value !== null && value !== '' && value !== undefined
    );

    const areRequiredParametersSet =
      parameters.selectedStocks?.length > 0 &&
      parameters.selectedAIModels?.length > 0 &&
      parameters.startDate !== null &&
      parameters.endDate !== null;
    if (areRequiredParametersSet) {
      fetchRuntimeEstimate(parameters);
    }
    setIsParametersSelected(hasSelectedParameters && areRequiredParametersSet);

  };

  const triggerRunButton = () => {
    if (runButtonRef.current && isParametersSelected) {
      runButtonRef.current.click();
    }
  };

  const startLoading = async () => {
    setIsLoading(true);
    setLoadingProgress(0);
    setLoadingText('Running recipe...');

    const totalSteps = 100;
    const stepSize = estimatedRuntimeSeconds ? totalSteps / (estimatedRuntimeSeconds * 1.2) : 5; 
    let currentProgress = 0;

    const updateProgress = () => {
      if (currentProgress < 95) { 
        currentProgress += stepSize;
        setLoadingProgress(Math.min(currentProgress, 95));

        if (currentProgress < 30) {
          setLoadingText('Processing data...');
        } else if (currentProgress < 60) {
          setLoadingText('Training models...');
        } else if (currentProgress < 90) {
          setLoadingText('Generating predictions...');
        } else {
          setLoadingText('Almost done!');
        }
      }
    };

    const progressInterval = setInterval(updateProgress, 1000); 

    try {
      await runRecipe();

      clearInterval(progressInterval);
      setLoadingProgress(100);
      setLoadingText('Completed successfully!');

      await new Promise((resolve) => setTimeout(resolve, 500));
      setIsLoading(false);
      setLoadingProgress(0);
      // const recipeId = useBacktestStore.getState().currentBacktest?.recipe.id;
      // if(recipeId){
      //   router.push(`/results/${recipeId}`)
      // }
      // else{
      //   showErrorToast("Error!", "Could not find the recipe ID")
      // }
      setShowResults(true);
    } catch (error) {
      clearInterval(progressInterval);
      console.error('Error running recipe:', error);
      setLoadingText('An error occurred. Redirecting...');
      await new Promise((resolve) => setTimeout(resolve, 1500));
      router.push('/');
    }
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

  const runButtonLabel =
    showResults || (currentBacktest && currentBacktest.recipe && currentBacktest.recipe.id)
      ? 'Run'
      : 'Run';

  return (
    <div className="relative min-h-[calc(100vh-64px)] flex flex-col lg:flex-row overflow-x-hidden">
      <button
        className="lg:hidden absolute top-1 left-4 z-40 bg-white p-2 rounded-lg shadow-md"
        onClick={() => setIsSidebarOpen(true)}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <Sidebar
        onParametersComplete={handleSidebarParametersComplete}
        isOpen={isSidebarOpen}
        showResults={showResults}
        onRunRecipe={triggerRunButton}
        isCreateRecipePage={true}
        isParametersSelected={isParametersSelected}
        initialRecipeName={initialRecipeName}
      />

      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className="flex-grow p-4 pt-16 lg:pt-8 lg:pl-8 min-w-0">
        <div className="space-y-4">


          {isLoading ? (
            <div className="mb-4">
              <div className="text-base sm:text-lg text-gray-500 mb-2">{loadingText}</div>
              <div className="h-2 w-full bg-[#F4F4F5] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#4F378A] rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${loadingProgress}%` }}
                />
              </div>
            </div>
          ) : (
            !showResults && (
              <div className="text-base sm:text-lg text-gray-600 mb-4 mt-14">
                {/* {isParametersSelected && estimatedRuntime
                  ? `Estimated run-time: ${estimatedRuntime}`
                  : 'You can see estimated time once you enter all parameters'} */}
              </div>
            )
          )}

          <div className="flex flex-wrap gap-4">
            <button
              ref={runButtonRef}
              className={`flex items-center justify-center gap-2 ml-4 ${isParametersSelected ? 'bg-[#4F378A] text-white' : 'bg-[#D9D9D9]'
                } text-black rounded-lg px-4 py-2 sm:px-5 sm:py-3 transition-colors mb-4 mt-14 group w-full sm:w-auto`}
              onClick={startLoading}
              disabled={!isParametersSelected}
            >
              <Image
                src="/images/button/startContent.png"
                alt="Run"
                width={24}
                height={24}
                className={`${isParametersSelected ? 'invert brightness-0 group-hover:invert-[1]' : ''}`}
              /> 
              <span className="font-medium">{runButtonLabel}</span>
            </button>

            {showResults && user && currentBacktest?.recipe?.id && (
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
          </div>

          {showResults ? (
            <Results />
          ) : isLoading ? (
            <LoadingState />
          ) : (
            <div className="border-4 border-dashed border-gray-300 h-[500px] rounded-2xl p-6 sm:p-12 grid sm:grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10 w-full place-items-center">
              <div className="flex justify-center lg:justify-end">
                <Image
                  src="/images/results/Group 34.svg"
                  alt="Start Predicting"
                  width={280}
                  height={280}
                  className="w-[280px] sm:w-[360px] h-auto lg:ml-20"
                />
              </div>
              <div className="space-y-4 sm:space-y-6 text-center lg:text-left max-w-[460px] mx-auto lg:mx-0">
                <h2 className="text-xl sm:text-2xl font-semibold text-gray-900">Ready to start predicting?</h2>
                <p className="text-base sm:text-lg text-gray-600">
                  Click the {runButtonLabel} button above to {runButtonLabel === 'Run' ? 'start' : 'update'} generating predictions based on your selected parameters.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CreateRecipePage() {
  return (
    <Suspense fallback={<div className="p-4">Loading...</div>}>
      <CreateRecipeContent />
    </Suspense>
  );
}
