'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import ExistingRecipes from '@/components/layout/ExistingRecipes';
import { useBacktestStore } from '@/store/backtestStore';
import { getBacktestResults } from '@/lib/api/backend/recipes';
import { useHyperparamsStore } from '@/store/hyperparamsStore';
import { showErrorToast } from '@/components/HeroUI/Toast';
import CustomSpinner from '@/components/HeroUI/Spinner/Spinner';

export default function ExistingRecipePage({ params: asyncParams }: { params: Promise<{ id: string }> }) {
  const { currentBacktest, setCurrentBacktest, setLoading } = useBacktestStore();
  const { loadFromBacktestResponse } = useHyperparamsStore();
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const params = use(asyncParams)
  const recipeId = params.id;

  useEffect(() => {
    const fetchBacktestData = async () => {
      if (!currentBacktest || currentBacktest.recipe.id !== recipeId) {
        setIsLoading(true);
        setLoading(true);

        try {
          const backtestData = await getBacktestResults(recipeId);
          setCurrentBacktest(backtestData);

          if (backtestData && backtestData.hyperparameters) {
            loadFromBacktestResponse(backtestData);
          }
        } catch (error) {
          console.error('Error fetching backtest results:', error);
          showErrorToast("Error!", 'Failed to fetch backtest results');
          router.push('/recipes');
        } finally {
          setIsLoading(false);
          setLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    };

    fetchBacktestData();
  }, [recipeId, currentBacktest, setCurrentBacktest, setLoading, loadFromBacktestResponse, router]);

  const handleBackToRecipes = () => {
    router.push('/recipes');
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50">
        <CustomSpinner />
      </div>)
  }

  return (
    <ExistingRecipes setShowResults={handleBackToRecipes} />
  );
}