import { API_URL } from "@/config/brand";
import { useAuthStore } from '@/store/authStore';
import axios from 'axios';

interface NormalizationMethod {
  id: string;
  name: string;
  description: string;
  scaler: string;
  default?: boolean;
}

interface NormalizationMethodsResponse {
  status: string;
  data: {
    methods: NormalizationMethod[];
  };
}

export const getNormalizationMethods = async (): Promise<NormalizationMethodsResponse> => {
  try {
    const response = await axios.get<NormalizationMethodsResponse>(
      `${API_URL}/api/v2/normalization-methods`,
      {
        headers: {
          'Authorization': `Bearer ${useAuthStore.getState().token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching normalization methods:', error);
    throw error;
  }
};