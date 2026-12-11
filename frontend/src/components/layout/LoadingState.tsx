import React from 'react';
import { Skeleton } from '@/components/HeroUI/Skeleton';

export const LoadingState = () => {
  return (
    <div className="w-full h-full max-h-[600px] max-w-[1400px] space-y-6">
      <div className="space-y-4">
        <Skeleton className="w-1/4 h-8" />
        <Skeleton className="w-1/3 h-6" />
      </div>
      <div className="border-4 border-dashed border-gray-300 rounded-2xl p-12">
        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-6">
            <Skeleton className="w-full h-48" />
            <div className="space-y-4">
              <Skeleton className="w-3/4 h-6" />
              <Skeleton className="w-2/3 h-6" />
              <Skeleton className="w-1/2 h-6" />
            </div>
          </div>
          <div className="space-y-6">
            <Skeleton className="w-full h-64" />
            <div className="space-y-4">
              <Skeleton className="w-4/5 h-6" />
              <Skeleton className="w-3/4 h-6" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default LoadingState;