import { API_URL } from "@/config/brand";
import axios from 'axios';

interface ParameterRange {
  min?: number;
  max?: number;
  type: string;
  options?: (string | number | boolean | null)[];
}
interface ModelParameters {
  [key: string]: any;
}
interface AIModel {
  id: string;
  name: string;
  type: string;
  description: string;
  default_parameters: ModelParameters;
  parameter_ranges: {
    [key: string]: ParameterRange;
  };
}
interface AvailableModelsResponse {
  status: string;
  data: {
    models: AIModel[];
  };
}
export const getAvailableModels = async (): Promise<AvailableModelsResponse> => {
  try {
    const response = await axios.get<AvailableModelsResponse>(
      `${API_URL}/api/v2/available-models`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching available models:', error);
    throw error;
  }
};