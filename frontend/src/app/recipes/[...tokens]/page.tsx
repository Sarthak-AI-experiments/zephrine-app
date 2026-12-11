"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { setupTokenRefreshTimer } from "@/services/authService";

export default function TokenHandler() {
  const router = useRouter();
  const params = useParams();
  const setTokensFromSSO = useAuthStore((state) => state.setTokensFromSSO);
  const [logs, setLogs] = useState<string[]>([]);
  
  const addLog = (message: string) => {
    console.log(`TokenHandler: ${message}`);
    console.log(logs)
    setLogs(prev => [...prev, `${new Date().toISOString().split('T')[1].split('.')[0]}: ${message}`]);
  };
  
  useEffect(() => {
    const handleTokens = async () => {
      addLog("Processing tokens from URL path");
      addLog(`URL params: ${JSON.stringify(params)}`);
      addLog(`Full URL: ${window.location.href}`);
      
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const accessTokenParam = urlParams.get("accessToken");
        const refreshTokenParam = urlParams.get("refreshToken");
        
        if (accessTokenParam && refreshTokenParam) {
          addLog("Found tokens in query parameters");
          addLog(`Access token from query: ${accessTokenParam.substring(0, 10)}...`);
          addLog(`Refresh token from query: ${refreshTokenParam.substring(0, 10)}...`);
          
          await setTokensFromSSO(accessTokenParam, refreshTokenParam);
          addLog("Tokens from query params stored successfully");
          
          setupTokenRefreshTimer();
          addLog("Token refresh timer set up");
          
          addLog("Redirecting to /recipes");
          router.replace("/recipes");
          return;
        }
        
        if (params?.tokens && Array.isArray(params.tokens) && params.tokens.length > 0) {
          const tokenSegment = params.tokens.join('/');
          addLog(`Token segment: ${tokenSegment}`);
          
          const decodedSegment = decodeURIComponent(tokenSegment);
          addLog(`Decoded segment: ${decodedSegment.substring(0, 20)}...`);
          
          if (decodedSegment.includes('&')) {
            const [accessToken, refreshToken] = decodedSegment.split('&');
            
            if (accessToken && refreshToken) {
              addLog("Successfully extracted tokens using & separator");
              addLog(`Access token: ${accessToken.substring(0, 10)}...`);
              addLog(`Refresh token: ${refreshToken.substring(0, 10)}...`);
              
              await setTokensFromSSO(accessToken, refreshToken);
              addLog("Tokens stored successfully");
              
              setupTokenRefreshTimer();
              addLog("Token refresh timer set up");
              
              addLog("Redirecting to /recipes");
              router.replace("/recipes");
              return;
            }
          }
          
          const jwtPattern = /(eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+)&(eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+)/;
          const jwtMatch = decodedSegment.match(jwtPattern);
          
          if (jwtMatch && jwtMatch.length >= 3) {
            const accessToken = jwtMatch[1];
            const refreshToken = jwtMatch[2];
            
            addLog("Successfully extracted tokens using JWT pattern");
            addLog(`Access token: ${accessToken.substring(0, 10)}...`);
            addLog(`Refresh token: ${refreshToken.substring(0, 10)}...`);
            
            await setTokensFromSSO(accessToken, refreshToken);
            addLog("Tokens stored successfully");
            
            setupTokenRefreshTimer();
            addLog("Token refresh timer set up");
            
            addLog("Redirecting to /recipes");
            router.replace("/recipes");
            return;
          }
          
          addLog("Checking for tokens in cookies");
          const cookies = document.cookie.split(";").reduce((acc, cookie) => {
            const [key, ...valueParts] = cookie.trim().split("=");
            const value = valueParts.join("=");
            if (key) acc[key] = value;
            return acc;
          }, {} as Record<string, string>);
          
          addLog(`Available cookies: ${Object.keys(cookies).join(', ')}`);
          
          const sessionToken = cookies['session_token'];
          const refreshToken = cookies['refresh_token'];
          
          if (sessionToken && refreshToken) {
            addLog("Found tokens in cookies");
            addLog(`Session token: ${sessionToken.substring(0, 10)}...`);
            addLog(`Refresh token: ${refreshToken.substring(0, 10)}...`);
            
            await setTokensFromSSO(sessionToken, refreshToken);
            addLog("Tokens from cookies stored successfully");
            
            setupTokenRefreshTimer();
            addLog("Token refresh timer set up");
            
            addLog("Redirecting to /recipes");
            router.replace("/recipes");
            return;
          }
        }
        
        addLog("Failed to extract tokens from URL or cookies");
        setTimeout(() => {
          router.replace("/login");
        }, 3000); 
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        addLog(`Error processing tokens: ${errorMessage}`);
        setTimeout(() => {
          router.replace("/login");
        }, 3000);
      }
    };
    
    handleTokens();
  }, [params, router, setTokensFromSSO]);
  
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6F7FB]">
      <div className="bg-white rounded-xl shadow-md w-full max-w-md p-8 text-center">
        <h2 className="text-lg font-semibold text-black mb-4">Authentication in Progress</h2>
        <div className="flex justify-center mb-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
        <p className="text-gray-700 mb-4">
          Processing your Google sign-in...
        </p>
      </div>
    </div>
  );
}
