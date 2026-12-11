import { API_URL } from "@/config/brand";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface User {
  username: string;
  email: string;
  role: string;
}

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  refreshAuthToken: () => Promise<boolean>;
  setTokensFromSSO: (accessToken: string, refreshToken: string) => Promise<void>;
  fetchUserProfile: () => Promise<User | null>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      refreshToken: null,
      user: null,
      login: async (email: string, password: string) => {
        try {
          const res = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
          const data = await res.json();
          console.log(data, "Login response");
          if (data.status === "success") {
            set({
              token: data.data.access_token,
              refreshToken: data.data.refresh_token,
              user: data.data.user,
            });
          } else {
            throw new Error(data.message || "Login failed");
          }
        } catch (error) {
          console.error("Login error:", error);
          throw error;
        }
      },
      logout: () => {
        set({ token: null, refreshToken: null, user: null });
        
        fetch(`${API_URL}/auth/logout`, {
          method: "POST",
        }).catch(error => {
          console.error("Logout error:", error);
        });
      },
      
      fetchUserProfile: async () => {
        try {
          console.log('Fetching user profile');
          const response = await fetch(`${API_URL}/auth/users/me`, {
            method: "GET",
            headers: {
              'Accept': 'application/json',
              Authorization: `Bearer ${get().token}`
            } 
          });
          
          console.log('Profile response status:', response.status);
          
          if (!response.ok) {
            throw new Error("Failed to fetch user profile");
          }
          
          const data = await response.json();
          console.log('Profile data:', data);
          
          if (data && data.email) {
            const user = {
              username: data.username || '',
              email: data.email || '',
              role: data.role || 'user'
            };
            console.log('Setting user in store from direct response:', user);
            set({ user });
            
            const cookies = document.cookie.split(';').reduce((acc, cookie) => {
              const [key, value] = cookie.trim().split('=');
              acc[key] = value;
              return acc;
            }, {} as Record<string, string>);
            
            const sessionToken = cookies['session_token'];
            const refreshToken = cookies['refresh_token'];
            
            if (sessionToken && refreshToken && (!get().token || !get().refreshToken)) {
              console.log('Found tokens in cookies, updating store');
              set({
                token: sessionToken,
                refreshToken: refreshToken
              });
            }
            
            return user;
          } else if (data.data && data.data.user) {
            const user = data.data.user;
            console.log('Setting user in store from nested response:', user);
            set({ user });
            
            const cookies = document.cookie.split(';').reduce((acc, cookie) => {
              const [key, value] = cookie.trim().split('=');
              acc[key] = value;
              return acc;
            }, {} as Record<string, string>);
            
            const sessionToken = cookies['session_token'];
            const refreshToken = cookies['refresh_token'];
            
            if (sessionToken && refreshToken && (!get().token || !get().refreshToken)) {
              console.log('Found tokens in cookies, updating store');
              set({
                token: sessionToken,
                refreshToken: refreshToken
              });
            }
            
            return user;
          }
          return null;
        } catch (error) {
          console.error("Profile fetch error:", error);
          return null;
        }
      },
      setTokensFromSSO: async (accessToken: string, refreshToken: string) => {
        try {
          console.log('Setting tokens from SSO', { accessToken: accessToken.substring(0, 10) + '...', refreshToken: refreshToken.substring(0, 10) + '...' });
          
          try {
            const tokenPayload = JSON.parse(atob(accessToken.split('.')[1]));
            console.log('Successfully parsed token payload', { username: tokenPayload.username, email: tokenPayload.email });
            
            set({
              token: accessToken,
              refreshToken: refreshToken,
              user: {
                username: tokenPayload.username || '',
                email: tokenPayload.email || '',
                role: tokenPayload.role || 'user'
              }
            });
            console.log('Tokens and basic user info stored in auth store');
          } catch (parseError) {
            console.error('Error parsing token payload:', parseError);
            set({
              token: accessToken,
              refreshToken: refreshToken
            });
            console.log('Tokens stored in auth store (without user info)');
          }
          
          console.log('Validating token with backend');
          try {
            const testResponse = await fetch(`${API_URL}/auth/users/me`, {
              method: "GET",
              headers: { 
                "Authorization": `Bearer ${accessToken}`,
                "Accept": "application/json"
              },
            });
            
            console.log('Token validation response status:', testResponse.status);
            
            if (testResponse.ok) {
              const userData = await testResponse.json();
              console.log('Token validation successful, received user data:', userData);
              
              if (userData) {
                const userObj = {
                  username: userData.username || '',
                  email: userData.email || '',
                  role: userData.role || 'user'
                };
                
                console.log('Setting user data from /me endpoint:', userObj);
                set({ user: userObj });
                console.log('Updated user data in auth store');
              } else if (userData.data && userData.data.user) {
                set({
                  user: userData.data.user
                });
                console.log('Updated user data in auth store (using data.user)'); 
              }
            } else {
              console.warn('Token validation failed with status:', testResponse.status);
            }
          } catch (validationError) {
            console.error('Error validating token with backend:', validationError);
          }
          
        } catch (error) {
          console.error("SSO token setup error:", error);
          throw error;
        }
      },
      refreshAuthToken: async () => {
        console.log('Attempting to refresh auth token');
        
        const extractCookies = () => {
          return document.cookie.split(';').reduce((acc, cookie) => {
            const parts = cookie.trim().split('=');
            if (parts.length >= 2) {
              const key = parts[0].trim();
              const value = parts.slice(1).join('=');
              if (key) acc[key] = value;
            }
            return acc;
          }, {} as Record<string, string>);
        };
        
        try {
          const currentRefreshToken = get().refreshToken;
          const currentAccessToken = get().token;
          
          if (currentRefreshToken && currentAccessToken) {
            console.log('Using store tokens for refresh');
            try {
              const res = await fetch(`${API_URL}/auth/refresh`, {
                method: "POST",
                headers: { 
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${currentAccessToken}`
                },
                body: JSON.stringify({ refresh_token: currentRefreshToken }),
              });
              
              if (res.ok) {
                const data = await res.json();
                console.log('Token refresh succeeded using store tokens');
                
                if (data.status === "success" && data.data) {
                  if (data.data.access_token && data.data.refresh_token) {
                    set({
                      token: data.data.access_token,
                      refreshToken: data.data.refresh_token,
                    });
                    return true;
                  }
                }
              } else {
                console.log('Token refresh failed with status:', res.status);
              }
            } catch (storeTokenError) {
              console.error('Error refreshing with store tokens:', storeTokenError);
            }
          }
          
          console.log('Checking cookies for tokens');
          const cookies = extractCookies();
          console.log('Available cookies:', Object.keys(cookies));
          
          const refreshTokenFromCookie = cookies['refresh_token'];
          const accessTokenFromCookie = cookies['session_token'];
          
          if (refreshTokenFromCookie && accessTokenFromCookie) {
            console.log('Found tokens in cookies, updating store and trying refresh');
            set({
              refreshToken: refreshTokenFromCookie,
              token: accessTokenFromCookie
            });
            
            try {
              const cookieRes = await fetch(`${API_URL}/auth/refresh`, {
                method: "POST",
                headers: { 
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${accessTokenFromCookie}`
                },
                body: JSON.stringify({ refresh_token: refreshTokenFromCookie }),
              });
              
              if (cookieRes.ok) {
                const cookieData = await cookieRes.json();
                console.log('Cookie-based refresh succeeded');
                
                if (cookieData.status === "success" && cookieData.data) {
                  if (cookieData.data.access_token && cookieData.data.refresh_token) {
                    set({
                      token: cookieData.data.access_token,
                      refreshToken: cookieData.data.refresh_token,
                    });
                    return true;
                  }
                }
              } else {
                console.log('Cookie-based refresh failed with status:', cookieRes.status);
              }
            } catch (cookieError) {
              console.error('Error refreshing with cookie tokens:', cookieError);
            }
          }
          
          console.log('Checking if we have valid cookie-based auth');
          try {
            const profileRes = await fetch(`${API_URL}/auth/users/me`, {
              method: "GET",
              headers: {
                'Accept': 'application/json',
                Authorization: `Bearer ${get().token}`
              },
            });
            
            if (profileRes.ok) {
              console.log('Cookie-based auth is working, no need for token refresh');
              const userData = await profileRes.json();
              if (userData.data && userData.data.user) {
                set({ user: userData.data.user });
                
                const freshCookies = extractCookies();
                const freshSessionToken = freshCookies['session_token'];
                const freshRefreshToken = freshCookies['refresh_token'];
                
                if (freshSessionToken && freshRefreshToken) {
                  console.log('Found tokens in cookies after profile check');
                  set({
                    token: freshSessionToken,
                    refreshToken: freshRefreshToken
                  });
                }
              }
              return true;
            }
          } catch (profileError) {
            console.error('Profile check failed:', profileError);
          }
          
          throw new Error("No refresh token available");
          
        } catch (error) {
          console.error("Refresh token error:", error);
        
          if (error instanceof Error && error.message !== "No refresh token available") {
            get().logout();
          }
          throw error;
        }
      },
    }),
    {
      name: "auth-storage",
      
    }
  )
);