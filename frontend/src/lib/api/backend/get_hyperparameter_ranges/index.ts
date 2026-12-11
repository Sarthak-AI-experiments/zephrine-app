import { API_URL } from "@/config/brand";
import axios from 'axios';
export interface HyperparameterRangeData {
  type: string;
  range?: [number, number];
  options?: any[];
  default: any;
  description: string;
}

export interface HyperparameterRangesResponse {
  status: string;
  message: string;
  data: Record<string, Record<string, HyperparameterRangeData>>;
}

export const getHyperparameterRanges = async (): Promise<HyperparameterRangesResponse> => {
  try {
    const response = await axios.get<HyperparameterRangesResponse>(
      `${API_URL}/api/v2/models/hyperparameter-ranges`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching hyperparameter ranges:', error);
    return {
      status: 'error',
      message: 'Failed to fetch hyperparameter ranges',
      data: {}
    };
  }
};