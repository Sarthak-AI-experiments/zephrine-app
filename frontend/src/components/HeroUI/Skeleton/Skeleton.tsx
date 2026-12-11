import React from 'react';
import { twMerge } from 'tailwind-merge';

interface SkeletonProps {
  className?: string;
  children?: React.ReactNode;
  variant?: 'default' | 'wave' | 'pulse';
}

export const Skeleton: React.FC<SkeletonProps> = ({ 
  className, 
  children, 
  variant = 'default' 
}) => {
  const getAnimationClass = () => {
    switch (variant) {
      case 'pulse':
        return 'animate-pulse';
      case 'wave':
        return 'skeleton-loader';
      case 'default':
      default:
        return 'skeleton-loader';
    }
  };

  return (
    <div
      className={twMerge(
        'rounded-lg bg-[#F4F4F5]',
        getAnimationClass(),
        className
      )}
    >
      {children}
    </div>
  );
};

export default Skeleton;
