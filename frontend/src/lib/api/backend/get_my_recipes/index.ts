import { API_URL } from "@/config/brand";
import api from '@/lib/utils/api';
import { useAuthStore } from '@/store/authStore';

export interface Recipe {
  id: string;
  name: string;
  created_at: string;
  last_edited_at: string;
}

export interface RecipesResponse {
  status: string;
  message: string;
  data: {
    page: number;
    limit: number;
    total_count: number;
    total_pages: number;
    recipes: Recipe[];
  };
  next_page?: string;
}

export const getMyRecipes = async (
  page: number = 1, 
  limit: number = 6, 
  search?: string,
  sort_by?: string,
  sort_order?: 'asc' | 'desc'
): Promise<RecipesResponse> => {
  try {
    const searchParam = search ? `&search=${encodeURIComponent(search)}` : '';
    const sortByParam = sort_by ? `&sort_by=${sort_by}` : '';
    const sortOrderParam = sort_order ? `&sort_order=${sort_order}` : '';
    const response = await api.get<RecipesResponse>(
      `${API_URL}/api/v2/recipes/my_recipes?page=${page}&limit=${limit}${searchParam}${sortByParam}${sortOrderParam}`,
      {
        headers: {
          'Authorization': `Bearer ${useAuthStore.getState().token}`,
          'Content-Type': 'application/json'
        },
      }
    );
    return response.data;
  } catch (error) {
   throw error;
  }
};