import { API_URL } from "@/config/brand";
import { ensureValidToken } from '@/services/authService';
const API_BASE_URL = `${API_URL}`;

export const apiClient = {
  async get<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = await ensureValidToken();
    if (!token) {
      throw new Error('Authentication failed');
    }
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    return response.json();
  },
  
  async post<T>(endpoint: string, data: any, options: RequestInit = {}): Promise<T> {
    const token = await ensureValidToken();
    if (!token) {
      throw new Error('Authentication failed');
    }
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    return response.json();
  },

  async patch<T>(endpoint: string, data: any, options: RequestInit = {}): Promise<T> {
    const token = await ensureValidToken();
    if (!token) {
      throw new Error('Authentication failed');
    }
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    return response.json();
  },

  async delete<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = await ensureValidToken();
    if (!token) {
      throw new Error('Authentication failed');
    }
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    return response.json();
  },
};