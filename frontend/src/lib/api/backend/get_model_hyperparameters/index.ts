import { API_URL } from "@/config/brand";
import { useAuthStore } from '@/store/authStore';
import axios from 'axios';

interface HyperparametersResponse {
  status: string;
  message: string;
  data: {
    model: string;
    hyperparameters: Record<string, any>;
  };
}
export const getModelHyperparameters = async (modelName: string): Promise<HyperparametersResponse> => {
  try {
    const response = await axios.get<HyperparametersResponse>(
      `${API_URL}/api/v2/models/${modelName}/hyperparameters`,
      {
        headers: {
          'Authorization': `Bearer ${useAuthStore.getState().token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching model hyperparameters:', error);
    return {
      status: 'error',
      message: 'Failed to fetch hyperparameters',
      data: {
        model: modelName,
        hyperparameters: {}
      }
    };
  }
};