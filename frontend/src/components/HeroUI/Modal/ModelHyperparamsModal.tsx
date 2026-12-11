'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Input } from '../Input/Input';
import { Select, SelectItem } from '../Select/Select';
import { Button } from '@/components/HeroUI/Button';
import { getModelHyperparameters } from '@/lib/api/backend/get_model_hyperparameters';
import { getHyperparameterRanges, HyperparameterRangeData } from '@/lib/api/backend/get_hyperparameter_ranges';
import { useHyperparamsStore } from '@/store/hyperparamsStore';


type HyperparameterValue = string | number | boolean | null;

interface ModelHyperparamsModalProps {
  isOpen: boolean;
  onClose: () => void;
  modelName: string;
  onSave: (params: Record<string, HyperparameterValue>) => void;
  onRemove?: (modelName: string) => void;
}

export default function ModelHyperparamsModal({ isOpen, onClose, modelName, onSave, onRemove }: ModelHyperparamsModalProps) {
  const [hyperparameters, setHyperparameters] = useState<Record<string, HyperparameterValue>>({});
  const [hyperparameterRanges, setHyperparameterRanges] = useState<Record<string, Record<string, HyperparameterRangeData>>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const { getModelHyperparams, setModelHyperparams } = useHyperparamsStore();

  useEffect(() => {
    const fetchHyperparameters = async () => {
      if (!isOpen || !modelName) return;

      setIsLoading(true);
      setError(null);
      try {
        const storedHyperparams = getModelHyperparams(modelName);        
        const [hyperparamsResponse, rangesResponse] = await Promise.all([
          getModelHyperparameters(modelName),
          getHyperparameterRanges()
        ]);
        
        if (Object.keys(storedHyperparams).length > 0) {
          console.log(storedHyperparams, "storedhp", Object.keys(storedHyperparams).length)
          setHyperparameters(storedHyperparams);
        } else {
          setHyperparameters(hyperparamsResponse.data.hyperparameters?.defaults || {});
        }
        
        setHyperparameterRanges(rangesResponse.data);
      } catch (err) {
        setError('Failed to fetch hyperparameters');
        console.error('Error fetching hyperparameters:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchHyperparameters();
  }, [isOpen, modelName, getModelHyperparams]);

  useEffect(() => {
    if (isOpen) {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });

      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const getParameterDescription = (key: string): string => {
    const modelRanges = hyperparameterRanges[modelName.toLowerCase()];
    return modelRanges?.[key]?.description || '';
  };

  const getParameterRangeText = (key: string): string => {
    const modelRanges = hyperparameterRanges[modelName.toLowerCase()];
    const paramRange = modelRanges?.[key];
    
    if (!paramRange) return '';
    
    if (paramRange.type === 'int' || paramRange.type === 'float') {
      if (paramRange.range) {
        return `Range: ${paramRange.range[0]} to ${paramRange.range[1]} (Default: ${paramRange.default})`;
      }
    } else if (paramRange.type === 'categorical' && paramRange.options) {
      return `Options: ${paramRange.options.map(o => o === null ? 'None' : o).join(', ')} (Default: ${paramRange.default === null ? 'None' : paramRange.default})`;
    } else if (paramRange.type === 'boolean') {
      return `Options: True/False (Default: ${paramRange.default})`;
    }
    
    return '';
  };

  const validateInput = (key: string, value: string): string => {
    if (value === '') return '';

    const currentValue = hyperparameters[key];
    const modelRanges = hyperparameterRanges[modelName.toLowerCase()];
    const paramRange = modelRanges?.[key];

    if (paramRange) {
      if ((paramRange.type === 'int' || paramRange.type === 'float') && paramRange.range) {
        const numValue = Number(value);
        
        if (isNaN(numValue)) {
          return 'Please enter a valid number';
        }
        
        if (numValue < paramRange.range[0] || numValue > paramRange.range[1]) {
          return `Value must be between ${paramRange.range[0]} and ${paramRange.range[1]}`;
        }
        
        if (paramRange.type === 'int' && !Number.isInteger(numValue)) {
          return 'Value must be a whole number';
        }
      }
    } else {
      if (typeof currentValue === 'number' || (!isNaN(Number(value)) && value !== '')) {
        const numValue = Number(value);

        if (isNaN(numValue)) {
          return 'Please enter a valid number';
        }

        if (key.includes('rate') || key.includes('alpha') || key.includes('lambda')) {
          if (numValue < 0 || numValue > 1) {
            return 'Value must be between 0 and 1';
          }
        }

        if (key.includes('max_') || key.includes('min_') || key.includes('n_') || key.includes('depth')) {
          if (numValue < 0) {
            return 'Value must be positive';
          }
        }
      }
    }

    return '';
  };

  const handleInputChange = (key: string, value: string) => {
    const errorMessage = validateInput(key, value);

    setValidationErrors(prev => ({
      ...prev,
      [key]: errorMessage
    }));

    if (value.toLowerCase() === 'true') {
      setHyperparameters(prev => ({
        ...prev,
        [key]: true
      }));
    } else if (value.toLowerCase() === 'false') {
      setHyperparameters(prev => ({
        ...prev,
        [key]: false
      }));
    } else {
      setHyperparameters(prev => ({
        ...prev,
        [key]: value === '' ? null : isNaN(Number(value)) ? value : Number(value)
      }));
    }
  };

  const formatLabel = (key: string): string => {
    return key
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleSave = () => {
    let hasErrors = false;
    const newValidationErrors: Record<string, string> = {};

    Object.entries(hyperparameters).forEach(([key, value]) => {
      if (typeof value === 'string' || typeof value === 'number') {
        const errorMessage = validateInput(key, value.toString());
        if (errorMessage) {
          newValidationErrors[key] = errorMessage;
          hasErrors = true;
        }
      }
    });

    if (hasErrors) {
      setValidationErrors(newValidationErrors);
      return;
    }

    setValidationErrors({});

    setModelHyperparams(modelName.toLowerCase(), hyperparameters);
    
    onSave(hyperparameters);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-start z-[100] backdrop-blur-none"
      style={{
        top: '6.7rem',
        left: '20.7rem',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
      }}>
      <div className="bg-[#F5F5F5] w-full max-w-md overflow-hidden flex flex-col rounded-r-lg"
        style={{ height: '88vh' }}>
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">{modelName}</h3>
          <button onClick={onClose}>
            <Image
              src="/images/sidebar/cross.svg"
              alt="Close"
              width={24}
              height={24}
              className="opacity-70 hover:opacity-100 hover:invert size-4"
            />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-grow overflow-y-auto">
          {isLoading ? (
            <div className="text-center py-4 text-black">Loading parameters...</div>
          ) : error ? (
            <div className="text-red-500 text-center py-4">{error}</div>
          ) : !hyperparameters || Object.keys(hyperparameters).length === 0 ? (
            <div className="text-center py-4">No hyperparameters available for this model.</div>
          ) : (
            <div className="space-y-4">
              {Object.entries(hyperparameters).map(([key, value]) => (
                <div key={key} className="relative flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      {(() => {
                        const modelRanges = hyperparameterRanges[modelName.toLowerCase()];
                        const paramRange = modelRanges?.[key];
                        
                        if (paramRange?.type === 'categorical' && paramRange.options) {
                          return (
                            <Select
                              label={formatLabel(key)}
                              className="w-full"
                              defaultSelectedKeys={[value !== null && value !== undefined ? value.toString() : '']}
                              variant="flat"
                              classNames={{
                                trigger: "bg-white hover:border-gray-400"
                              }}
                              onChange={(e) => handleInputChange(key, e.target.value)}
                            >
                              {paramRange.options.map((option: any) => (
                                <SelectItem key={option !== null ? option.toString() : 'null'} value={option !== null ? option.toString() : ''} classNames={{
                                  base: "text-black"
                                }}>
                                  {option !== null ? option.toString() : 'None'}
                                </SelectItem>
                              ))}
                            </Select>
                          );
                        }
                        
                        if (typeof value === 'boolean' || paramRange?.type === 'boolean') {
                          return (
                            <Select
                              label={formatLabel(key)}
                              className="w-full"
                              defaultSelectedKeys={[value !== null && value !== undefined ? value.toString() : '']}
                              variant="flat"
                              classNames={{
                                trigger: "bg-white hover:border-gray-400"
                              }}
                              onChange={(e) => handleInputChange(key, e.target.value)}
                            >
                              <SelectItem key="true" value="true" classNames={{
                                base: "text-black"
                              }}>True</SelectItem>
                              <SelectItem key="false" value="false" classNames={{
                                base: "text-black"
                              }}>False</SelectItem>
                            </Select>
                          );
                        }
                        
                        if ((paramRange?.type === 'int' || paramRange?.type === 'float') && paramRange.range) {
                          return (
                            <Input
                              label={formatLabel(key)}
                              type="number"
                              defaultValue={value !== null && value !== undefined ? value.toString() : ''}
                              className="w-full"
                              variant="flat"
                              step={paramRange.type === 'float' ? '0.01' : '1'}
                              min={paramRange.range[0]}
                              max={paramRange.range[1]}
                              classNames={{
                                input: "bg-white",
                                inputWrapper: "bg-white hover:border-gray-400"
                              }}
                              onChange={(e) => handleInputChange(key, e.target.value)}
                              isInvalid={!!validationErrors[key]}
                              errorMessage={validationErrors[key]}
                            />
                          );
                        }
                        
                        return (
                          <Input
                            label={formatLabel(key)}
                            type={typeof value === 'number' ? 'number' : 'text'}
                            defaultValue={value !== null && value !== undefined ? value.toString() : ''}
                            className="w-full"
                            variant="bordered"
                            step={typeof value === 'number' && value < 1 ? '0.01' : '1'}
                            classNames={{
                              input: "bg-white",
                              inputWrapper: "bg-white hover:border-gray-400"
                            }}
                            onChange={(e) => handleInputChange(key, e.target.value)}
                            isInvalid={!!validationErrors[key]}
                            errorMessage={validationErrors[key]}
                          />
                        );
                      })()}
                    </div>
                    <div className="relative group">
                      <button 
                        type="button"
                        className="focus:outline-none"
                        aria-label="Parameter information"
                      >
                        <Image
                          src="/images/sidebar/info.svg"
                          alt="Info"
                          width={20}
                          height={20}
                          className="opacity-70 hover:opacity-100"
                        />
                      </button>
                      <div className="absolute right-0 top-full mt-2 bg-white shadow-lg rounded-md p-3 z-50 w-64 text-sm hidden group-hover:block">
                        <p className="font-medium text-black">{formatLabel(key)}</p>
                        <p className="text-xs text-gray-600 mt-1">{getParameterDescription(key)}</p>
                        <p className="text-xs text-gray-600 mt-1">{getParameterRangeText(key)}</p>
                      </div>
                    </div>
                  </div>
                  {/* <div className="text-xs text-gray-500 ml-1">
                    {getParameterRangeText(key)}
                  </div> */}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-between gap-3 p-4 border-t border-gray-200">
          <div>
            <Button
              variant="bordered"
              color="danger"
              onPress={() => {
                if (onRemove) {
                  onRemove(modelName);
                  onClose();
                }
              }}
              className="border border-red-500 text-red-500"
            >
              Remove
            </Button>
          </div>
          <div className="flex gap-3">

          <Button
            onPress={onClose}
            variant="bordered"
            color="secondary"
          >
            Cancel
          </Button>
          <Button
            onPress={handleSave}
            color="secondary"
            isDisabled={isLoading || !!error}
          >
            Save
          </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
