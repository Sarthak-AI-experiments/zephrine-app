import { API_URL } from "@/config/brand";
import { useAuthStore } from '@/store/authStore';
import axios from 'axios';

interface TechnicalIndicator {
  name: string;
  indicators: string[];
}

interface TechnicalIndicatorsResponse {
  status: string;
  message: string;
  data: {
    categories: TechnicalIndicator[];
  };
}

export const getTechnicalIndicators = async (): Promise<TechnicalIndicatorsResponse> => {
  try {
    const response = await axios.get<TechnicalIndicatorsResponse>(
      `${API_URL}/api/v2/technical-indicators`,
      {
        headers: {
          'Authorization': `Bearer ${useAuthStore.getState().token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching technical indicators:', error);
    throw error;
  }
};