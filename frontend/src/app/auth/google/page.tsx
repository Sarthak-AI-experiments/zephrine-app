"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { setupTokenRefreshTimer } from "@/services/authService";

const extractCookies = (): Record<string, string> => {
  try {
    console.log("GoogleAuthCallback: Extracting cookies from document.cookie");
    console.log("GoogleAuthCallback: Raw cookie string:", document.cookie);

    const cookies = document.cookie.split(";").reduce((acc, cookie) => {
      const [key, ...valueParts] = cookie.trim().split("=");
      const value = valueParts.join("=");
      if (key) acc[key] = value;
      return acc;
    }, {} as Record<string, string>);

    console.log("GoogleAuthCallback: Available cookies:", Object.keys(cookies));
    return cookies;
  } catch (error) {
    console.error("GoogleAuthCallback: Error extracting cookies:", error);
    return {};
  }
};

function GoogleAuthCallbackContent() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(true);
  const [logs, setLogs] = useState<string[]>([]);
  const setTokensFromSSO = useAuthStore((state) => state.setTokensFromSSO);

  const addLog = (message: string) => {
    console.log(`GoogleAuthCallback: ${message}`);
    setLogs(prev => [...prev, `${new Date().toISOString().split('T')[1].split('.')[0]}: ${message}`]);
  };

  useEffect(() => {
    const processAuth = async () => {
      try {
        addLog("Starting Google authentication process");
        addLog(`Current URL: ${window.location.href}`);

        addLog("Checking for tokens in cookies");
        const cookies = extractCookies();
        const sessionToken = cookies['session_token'];
        const refreshCookie = cookies['refresh_token'];

        if (sessionToken && refreshCookie) {
          addLog("Found tokens in cookies");
          await setTokensFromSSO(sessionToken, refreshCookie);
          addLog("Tokens from cookies stored successfully");
          setupTokenRefreshTimer();
          router.push("/recipes");
          return;
        }
        const urlParams = new URLSearchParams(window.location.search);
        const accessToken = urlParams.get("accessToken");
        const refreshToken = urlParams.get("refreshToken");

        if (accessToken && refreshToken) {
          addLog("Found tokens in query parameters");
          await setTokensFromSSO(accessToken, refreshToken);
          addLog("Tokens from query params stored successfully");
          setupTokenRefreshTimer();
          router.push("/recipes");
          return;
        }


        addLog("No tokens found in cookies or query params. Redirecting to login");
        setTimeout(() => {
          router.push("/login");
        }, 3000);


        if (window.location.pathname === "/auth/google") {
          addLog("We are on the correct callback path");
          addLog("No tokens found in cookies, redirecting to login");
          setTimeout(() => {
            router.push("/login");
          }, 3000);
        } else {
          addLog(`Unexpected callback path: ${window.location.pathname}`);
          addLog("Redirecting to login page");
          setTimeout(() => {
            router.push("/login");
          }, 3000);
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Unknown error during authentication";
        addLog(`Authentication error: ${errorMessage}`);
        setError(`Authentication failed: ${errorMessage}`);
        console.error("GoogleAuthCallback: Error:", err);
      } finally {
        setIsProcessing(false);
      }
    };

    processAuth();
  }, [router, setTokensFromSSO]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6F7FB]">
      <div className="bg-white rounded-xl shadow-md w-full max-w-md p-8 text-center">
        {error ? (
          <div>
            <h2 className="text-lg font-semibold text-red-600 mb-4">Authentication Error</h2>
            <p className="text-gray-700 mb-4">{error}</p>
            <div className="mb-4 text-left p-2 bg-gray-100 rounded text-xs overflow-auto max-h-40">
              <pre>{logs.join('\n')}</pre>
            </div>
            <button
              onClick={() => router.push("/login")}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Return to Login
            </button>
          </div>
        ) : (
          <div>
            <h2 className="text-lg font-semibold text-black mb-4">Authentication in Progress</h2>
            <div className="flex justify-center mb-4">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
            <p className="text-gray-700 mb-4">
              {isProcessing
                ? "Completing your Google sign-in..."
                : "Authentication complete! Redirecting..."}
            </p>
            <div className="text-left p-2 bg-gray-100 rounded text-xs overflow-auto max-h-40">
              <pre>{logs.join('\n')}</pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GoogleAuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6F7FB]">
        <div className="bg-white rounded-xl shadow-md w-full max-w-md p-8 text-center">
          <h2 className="text-lg font-semibold text-black mb-4">Loading</h2>
          <div className="flex justify-center mb-4">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
          <p className="text-gray-700">Please wait...</p>
        </div>
      </div>
    }>
      <GoogleAuthCallbackContent />
    </Suspense>
  );
}