import { API_URL, COOKIE_DOMAIN } from "@/config/brand";
import { useAuthStore } from "@/store/authStore";

interface LoginResponse {
  status: string;
  message: string;
  data: {
    access_token: string;
    refresh_token: string;
    token_type: string;
    access_expires: string;
    refresh_expires: string;
    user: {
      username: string;
      email: string;
      role: string;
    };
  };
}

export const login = async (email: string, password: string): Promise<LoginResponse> => {
  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (data.status !== "success") {
      throw new Error(data.message || "Login failed");
    }
    return data;
  } catch (error) {
    console.error("Login error:", error);
    throw error;
  }
}

export const googleLogin = () => {
  console.log('SSO Login - Starting Google authentication flow');
  useAuthStore.getState().logout();
  document.cookie = `session_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; ${COOKIE_DOMAIN ? `domain=${COOKIE_DOMAIN}; ` : ''}secure; samesite=lax`;
  document.cookie = `refresh_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; ${COOKIE_DOMAIN ? `domain=${COOKIE_DOMAIN}; ` : ''}secure; samesite=lax`;
  document.cookie = 'session_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; secure; samesite=lax';
  document.cookie = 'refresh_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; secure; samesite=lax';
  localStorage.setItem('sso_flow_start', Date.now().toString());
  const ssoUrl = `${API_URL}/auth/login/google`;
  console.log('SSO Login - Redirecting to:', ssoUrl);
  window.location.href = ssoUrl;
};

export const downloadOosDataCsv = async (recipeId: string): Promise<Blob> => {
  const token = useAuthStore.getState().token;
  if (!token) {
    throw new Error("Authentication required");
  }
  try {
    const response = await fetch(`${API_URL}/admin/recipes/${recipeId}/download-oos-data`, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
    });
    if (!response.ok) {
      throw new Error(`Failed to download CSV: ${response.statusText}`);
    }
    return await response.blob();
  } catch (error) {
    console.error("Error downloading OOS data:", error);
    throw error;
  }
};