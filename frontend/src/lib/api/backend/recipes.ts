import { API_URL } from "@/config/brand";
import { RecipePayload, RecipeResponse } from '@/types/api';
import { BacktestResponse } from '@/store/backtestStore';
import { useAuthStore } from '@/store/authStore';

const API_BASE_URL = `${API_URL}/api/v2`;
// const API_TOKEN = useAuthStore.getState().token;

export async function createRecipe(payload: RecipePayload): Promise<RecipeResponse> {
  const response = await fetch(`${API_BASE_URL}/recipes`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${useAuthStore.getState().token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const body: RecipeResponse = await response.json();
  if (!response.ok) {
    throw new Error(body?.message || response.statusText);
  }
  if (body.status === 'error') {
    throw new Error(body.message);
  }
  return body;
}

export async function getBacktestResults(recipeId: string): Promise<BacktestResponse> {
  const response = await fetch(`${API_BASE_URL}/backtest_results/${recipeId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${useAuthStore.getState().token}`,
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  const res = await response.json()
  return res.data;
}

export async function renameRecipe(recipeId: string, newName: string): Promise<RecipeResponse> {
  const response = await fetch(`${API_BASE_URL}/recipes/${recipeId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${useAuthStore.getState().token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name: newName }),
  });
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
}

export async function duplicateRecipe(recipeId: string): Promise<RecipeResponse> {
  const response = await fetch(`${API_BASE_URL}/recipes/${recipeId}/duplicate`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${useAuthStore.getState().token}`,
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
}