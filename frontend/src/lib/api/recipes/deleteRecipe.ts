import { API_URL } from "@/config/brand";
import { useAuthStore } from '@/store/authStore';
import axios from 'axios';

export const deleteRecipe = async (recipeId: string) => {
  try {
    const response = await axios.delete(`${API_URL}/api/v2/recipes/${recipeId}`, {
      headers: {
        'Authorization': `Bearer ${useAuthStore.getState().token}`,
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};
