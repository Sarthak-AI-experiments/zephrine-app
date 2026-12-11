import { addToast } from '@heroui/toast';
import Image from 'next/image';
import React from 'react';
import { Copy } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastOptions {
  title?: string;
  description?: string;
}

export const showSuccessToast = (title: string, description?: string) => {
  addToast({
    title,
    description,
    color: 'secondary',
    variant: 'solid',
    icon:  React.createElement(Image, {
        src: '/images/sidebar/InitialState.svg',
        alt: 'Success',
        width: 24,
        height: 24,
      }),
    

    
  });
};

export const showErrorToast = (title: string, description?: string) => {
  const textToCopy = description || title;

  addToast({
    title,
    description,
    color: 'danger',
    variant: 'solid',

    endContent: (
      <button
        onClick={() => {
          if (!textToCopy) return;
          navigator.clipboard
            .writeText(textToCopy)
            .then(() => {
              addToast({
                title: 'Copied to clipboard',
                color: 'success',
                variant: 'bordered',
                timeout: 1000,
              });
            })
            .catch(() => {
              addToast({
                title: 'Copy failed',
                description: 'Could not copy to clipboard',
                color: 'warning',
                variant: 'solid',
                timeout: 2000,
              });
            });
        }}
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          cursor: 'pointer',
        }}
        aria-label="Copy error message"
      >
        <Copy size={16} />
      </button>
    ),
  });
};


export const showInfoToast = (title: string, description?: string,) => {
  addToast({
    title,
    description,
    color: 'primary',
    variant: 'solid',
  });
};

export const showWarningToast = (title: string, description?: string,) => {
  addToast({
    title,
    description,
    color: 'warning',
    variant: 'solid',
  });
};

export const showToast = (type: ToastType, options: ToastOptions) => {
  const { title, description } = options;
  
  const colorMap: Record<ToastType, 'primary' | 'secondary' | 'danger' | 'warning'> = {
    success: 'secondary',
    error: 'danger',
    info: 'primary',
    warning: 'warning'
  };

  addToast({
    title,
    description,
    color: colorMap[type],
    variant: 'solid',
  });
};

showToast.success = (title: string, description?: string) => {
  showToast('success', { title, description });
};

showToast.error = (title: string, description?: string) => {
  showToast('error', { title, description});
};

showToast.info = (title: string, description?: string) => {
  showToast('info', { title, description });
};

showToast.warning = (title: string, description?: string) => {
  showToast('warning', { title, description });
};

export default showToast;
