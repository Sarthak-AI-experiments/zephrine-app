import { API_URL } from "@/config/brand";
import axios from 'axios';
export interface StockCategory {
  name: string;
  indicators: string[];
}
export interface AvailableStocksResponse {
  status: string;
  message: string;
  data: {
    categories: StockCategory[];
  };
}

export const getAvailableStocks = async (): Promise<AvailableStocksResponse> => {
  try {
    const response = await axios.get<AvailableStocksResponse>(
      `${API_URL}/api/v2/available-stocks`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Failed to fetch available stocks:', error);
    return {
      status: 'error',
      message: 'Failed to fetch available stocks',
      data: {
        categories: []
      }
    };
  }
};