import { useState, useCallback } from 'react';

export const useNavigationState = () => {
  const [isNavigating, setIsNavigating] = useState(false);

  const startNavigation = useCallback(() => {
    setIsNavigating(true);
  }, []);

  const stopNavigation = useCallback(() => {
    setIsNavigating(false);
  }, []);

  return {
    isNavigating,
    startNavigation,
    stopNavigation
  };
};

export default useNavigationState;