'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { initAuthService } from '@/services/authService';

export const AuthInitializer: React.FC = () => {
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    initAuthService();
    
    if (token) {
      console.log('User is authenticated, token refresh service initialized');
    }
  }, [token]);

  return null;
};

export default AuthInitializer;
