import { API_URL } from "@/config/brand";
import { useAuthStore } from '@/store/authStore';

const API_BASE_URL = `${API_URL}/api/v2`;

export interface CheckRecipeNameResponse {
  exists: boolean;
  message: string;
}

export async function checkRecipeName(name: string): Promise<CheckRecipeNameResponse> {
  try {
    const encodedName = encodeURIComponent(name);
    const response = await fetch(`${API_BASE_URL}/recipes/check_name/${encodedName}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${useAuthStore.getState().token}`,
        'Content-Type': 'application/json',
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error checking recipe name:', error);
    return {
      exists: false,
      message: 'Unable to check recipe name availability'
    };
  }
}