import { API_URL } from "@/config/brand";
import { useAuthStore } from '@/store/authStore';
import { isTokenExpired, getTokenExpirationTime } from '@/utils/jwt';

const TOKEN_REFRESH_BUFFER = 300; 

let refreshTimerId: NodeJS.Timeout | null = null;

export const extractCookies = (): Record<string, string> => {
  console.log('Extracting cookies from document.cookie');
  console.log('Raw cookie string:', document.cookie);
  
  const result = document.cookie.split(';').reduce((acc, cookie) => {
    const parts = cookie.trim().split('=');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const value = parts.slice(1).join('=');
      if (key) {
        console.log(`Found cookie: ${key}`);
        acc[key] = value;
      }
    }
    return acc;
  }, {} as Record<string, string>);
  
  console.log('Extracted cookies:', Object.keys(result));
  return result;
};

export const ensureValidToken = async (): Promise<string | null> => {
  console.log('Ensuring valid token for API call');
  const { token, refreshToken: storeRefreshToken, refreshAuthToken } = useAuthStore.getState();
  
  console.log('Stored refresh token is:', storeRefreshToken);

  if (token) {
    console.log('Token exists in store, checking validity');
    if (!isTokenExpired(token, TOKEN_REFRESH_BUFFER)) {
      console.log('Token is still valid');
      return token;
    }
    
    console.log('Token is expired or will expire soon, refreshing');
    try {
      const success = await refreshAuthToken();
      if (success) {
        const newToken = useAuthStore.getState().token;
        console.log('Token refreshed successfully');
        return newToken;
      }
    } catch (error) {
      console.error('Failed to refresh token:', error);
    }
  }
  
  console.log('No valid token in store, checking cookies');
  const cookies = extractCookies();
  console.log('Available cookies:', Object.keys(cookies));
  
  const sessionToken = cookies['session_token'];
  const refreshToken = cookies['refresh_token'];
  
  if (sessionToken && refreshToken) {
    console.log('Found tokens in cookies, updating auth store');
    useAuthStore.setState({
      token: sessionToken,
      refreshToken: refreshToken
    });
    
    if (!isTokenExpired(sessionToken, TOKEN_REFRESH_BUFFER)) {
      console.log('Token from cookies is valid');
      return sessionToken;
    } else {
      console.log('Token from cookies is expired, trying refresh');
      try {
        const success = await refreshAuthToken();
        if (success) {
          const newToken = useAuthStore.getState().token;
          console.log('Token refreshed successfully');
          return newToken;
        }
      } catch (error) {
        console.error('Failed to refresh token from cookies:', error);
      }
    }
  }
  
  console.log('Checking if we have valid cookie-based auth with backend');
  try {
    const domainCookies = document.cookie.split(';').map(cookie => cookie.trim());
    console.log('Checking domain cookies:', domainCookies.length > 0 ? 'Found some cookies' : 'No cookies found');
    
    const currentToken = useAuthStore.getState().token;
    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };
    
    if (currentToken) {
      headers['Authorization'] = `Bearer ${currentToken}`;
    }
    
    const response = await fetch(`${API_URL}/auth/users/me`, {
      method: 'GET',
      headers: headers
    });
    
    console.log('Profile API response status:', response.status);
    
    if (response.ok) {
      const userData = await response.json();
      console.log('Valid auth confirmed, updating user data');
      
      if (userData.data && userData.data.user) {
        useAuthStore.setState({ user: userData.data.user });
        
        if (userData.data.access_token && userData.data.refresh_token) {
          console.log('Found tokens in user data response');
          useAuthStore.setState({
            token: userData.data.access_token,
            refreshToken: userData.data.refresh_token
          });
          return userData.data.access_token;
        }
      }
      
      return currentToken || '';
    }
  } catch (error) {
    console.error('Cookie authentication check failed:', error);
  }
  
  console.log('No valid authentication method found');
  return null;
};

export const setupTokenRefreshTimer = (): void => {
  if (refreshTimerId) {
    clearTimeout(refreshTimerId);
    refreshTimerId = null;
  }
  
  const { token, refreshAuthToken } = useAuthStore.getState();
  
  const expirationTime = getTokenExpirationTime(token);
  if (!expirationTime) return;
  
  const currentTime = Date.now();
  const timeUntilRefresh = Math.max(0, expirationTime - currentTime - TOKEN_REFRESH_BUFFER * 1000);
  
  refreshTimerId = setTimeout(async () => {
    try {
      const success = await refreshAuthToken();
      if (success) {
        setupTokenRefreshTimer();
      }
    } catch (error) {
      console.error('Automatic token refresh failed:', error);
    }
  }, timeUntilRefresh);
};

export const authenticatedFetch = async (
  url: string,
  options: RequestInit = {}
): Promise<Response> => {
  console.log(`Making authenticated request to: ${url}`);
  const token = await ensureValidToken();
  
  if (token === null) {
    console.error('Authentication failed, no valid token or cookies');
    throw new Error('Authentication failed');
  }
  
  const updatedOptions: RequestInit = {
    ...options,
  };
  
  if (token) {
    console.log('Using token-based authentication');
    updatedOptions.headers = {
      ...options.headers,
      'Authorization': `Bearer ${token}`,
    };
  } else {
    console.log('Using cookie-based authentication');
  }
  
  try {
    const response = await fetch(url, updatedOptions);
    console.log(`Response status for ${url}: ${response.status}`);
    return response;
  } catch (error) {
    console.error(`Fetch error for ${url}:`, error);
    throw error;
  }
};

export const initAuthService = async (): Promise<void> => {
  console.log('Initializing auth service');
  
  const cookies = extractCookies();
  console.log('Local cookies found during init:', Object.keys(cookies));
  
  const sessionToken = cookies['session_token'];
  const refreshToken = cookies['refresh_token'];
  
  const { token, fetchUserProfile, refreshAuthToken } = useAuthStore.getState();
  
  if (sessionToken && refreshToken && !token) {
    console.log('Found tokens in local cookies, updating auth store');
    useAuthStore.setState({
      token: sessionToken,
      refreshToken: refreshToken
    });
    
    try {
      await fetchUserProfile();
    } catch (error) {
      console.error('Failed to fetch user profile during init:', error);
    }
  }
  
  if (token || sessionToken) {
    console.log('Setting up token refresh timer');
    setupTokenRefreshTimer();
  } else {
    try {
      console.log('Checking for auth with backend');
      
      const domainCookies = document.cookie.split(';').map(cookie => cookie.trim());
      console.log('Checking domain cookies:', domainCookies.length > 0 ? 'Found some cookies' : 'No cookies found');
      
      const response = await fetch(`${API_URL}/auth/users/me`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          Authorization: `Bearer ${useAuthStore.getState().token}`
        }
      });
      
      if (response.ok) {
        console.log('Valid auth found, processing user data');
        const userData = await response.json();
        
        if (userData.data && userData.data.user) {
          useAuthStore.setState({ user: userData.data.user });
          
          if (userData.data.access_token && userData.data.refresh_token) {
            console.log('Found tokens in user data response');
            useAuthStore.setState({
              token: userData.data.access_token,
              refreshToken: userData.data.refresh_token
            });
            setupTokenRefreshTimer();
          }
        }
      } else if (response.status === 401) {
        console.log('Authentication required, checking for tokens in cookies');
        
        const cookies = extractCookies();
        const sessionToken = cookies['session_token'];
        const refreshToken = cookies['refresh_token'];
        
        if (sessionToken && refreshToken) {
          console.log('Found tokens in cookies, updating auth store');
          useAuthStore.setState({
            token: sessionToken,
            refreshToken: refreshToken
          });
          setupTokenRefreshTimer();
          
          try {
            await fetchUserProfile();
          } catch (profileError) {
            console.error('Failed to fetch user profile with token:', profileError);
          }
        } else {
          try {
            await refreshAuthToken();
          } catch (refreshError) {
            console.error('Token refresh failed during init:', refreshError);
          }
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
    }
  }
  
  useAuthStore.subscribe((state) => {
    if (state.token) {
      setupTokenRefreshTimer();
    } else if (refreshTimerId) {
      clearTimeout(refreshTimerId);
      refreshTimerId = null;
    }
  });
  
  console.log('Auth service initialization complete');
};
