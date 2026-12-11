'use client';
import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '../HeroUI/Input/Input';
import { Button } from '../HeroUI/Button/Button';
import { checkRecipeName } from '@/lib/api/backend/check_recipe_name';
import { Spinner } from '@heroui/react';
interface CreateRecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CreateRecipeModal = ({ isOpen, onClose }: CreateRecipeModalProps) => {
  const router = useRouter();
  const [recipeName, setRecipeName] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const recipeNameTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setRecipeName('');
      setError('');
      setSuccessMessage('');
      setIsChecking(false);
    }
  }, [isOpen]);

  const handleRecipeNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setRecipeName(newName);
    setError('');
    setSuccessMessage('');
    if (newName.trim() === '') {
      setError('Recipe name is required');
      return;
    }
    if (recipeNameTimeoutRef.current) {
      clearTimeout(recipeNameTimeoutRef.current);
    }
    setIsChecking(true);
    recipeNameTimeoutRef.current = setTimeout(async () => {
      try {
        const response = await checkRecipeName(newName);
        if (response.exists) {
          setError(response.message);
          setSuccessMessage('');
        } else {
          setError('');
          setSuccessMessage(response.message);
        }
      } catch (error) {
        console.error('Error checking recipe name:', error);
        setError('Failed to check recipe name availability');
      } finally {
        setIsChecking(false);
      }
    }, 500); 
  };

  const handleContinue = () => {
    if (!recipeName.trim() || error) {
      return;
    }
    router.push(`/create-recipe?name=${encodeURIComponent(recipeName)}`);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !error && recipeName.trim()) {
      handleContinue();
    }
  };
  const handleClose = () => {
    const event = new CustomEvent('recipeModalClosed');
    window.dispatchEvent(event);
    onClose();
  };
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
        <h3 className="text-xl text-[#4F378A] font-semibold mb-4">Create New Recipe</h3>
        <div className="mb-6">
          <label htmlFor="recipeName" className="block text-sm font-medium text-gray-700 mb-1">
            Recipe Name
          </label>
          <Input
            ref={inputRef}
            id="recipeName"
            type="text"
            value={recipeName}
            onChange={handleRecipeNameChange}
            onKeyDown={handleKeyDown}
            placeholder="Enter recipe name"
            className="w-full"
            isInvalid={!!error}
            errorMessage={error}
            description={successMessage}
            endContent={isChecking && <Spinner size="sm" color="secondary" />}
          />
        </div>
        <div className="flex justify-end gap-4">
          <Button
            onPress={handleClose}
            variant="bordered"
            className="px-4 py-2 border-2 border-gray-300 text-[#4F378B] hover:text-gray-800"
          >
            Cancel
          </Button>
          <Button
            onPress={handleContinue}
            variant="solid"
            color='secondary'
            disabled={!recipeName.trim() || !!error || isChecking}
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
};
export default CreateRecipeModal;