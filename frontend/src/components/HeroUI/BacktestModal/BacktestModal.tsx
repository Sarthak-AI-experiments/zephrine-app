'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Accordion,
  AccordionItem,
  Select,
  SelectItem,
  Button,
} from '@heroui/react';
import { Input } from '../Input/Input';
import { CustomTooltip, TooltipItem } from '../Tooltip';
import useOutsideClickOrScroll from '@/lib/hooks/useOutsideClickOrScroll';

export interface BacktestOptions {
  initialInvestment: string;
  tradingFee: string;
  predictionProbability: string;
  backtestType: string;
  strategyType: string;
}

interface BacktestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (params: BacktestOptions) => void;
  initialOptions?: BacktestOptions;
}

const backtestTooltipItems: Record<keyof BacktestOptions, TooltipItem[]> = {
  initialInvestment: [
    {
      title: 'Initial Investment',
      description:
        'Set the starting dollar amount for your backtest. All returns and metrics are based on this starting value.',
    },
  ],
  tradingFee: [
    {
      title: 'Trading Fee',
      description:
        'Add a cost to each trade, entered as a decimal (not a percentage). For example, enter 0.001 for a 0.1% trading fee.',
    },
  ],
  predictionProbability: [
    {
      title: 'Prediction Probability',
      description:
        'Set the minimum confidence level needed to make a buy trade. For example, 0.7 means the model only buys if it is 70% confident or higher.',
    },
  ],
  backtestType: [
    {
      title: 'Backtest Type',
      description: (
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Fixed</strong>: uses the same amount for every trade, adding up profits without reinvesting.
          </li>
          <li>
            <strong>Compounded</strong>: reinvests profits into the next trade, simulating real portfolio growth.
          </li>
        </ul>
      ),
    },
  ],
  strategyType: [
    {
      title: 'Strategy Type',
      description: (
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Long Only</strong>: buys on bullish signals and sits out otherwise.
          </li>
          <li>
            <strong>Long and Short</strong> (not yet available): buys on bullish signals and sells short on bearish ones.
          </li>
        </ul>
      ),
    },
  ],
};

const SAVE_KEYS: (keyof BacktestOptions)[] = [
  'initialInvestment',
  'tradingFee',
  'predictionProbability',
];

export default function BacktestModal({
  isOpen,
  onClose,
  onSave,
  initialOptions,
}: BacktestModalProps) {
  const [selectedKeys, setSelectedKeys] = useState<any>(isOpen ? ['1'] : []);
  const [backtestOptions, setBacktestOptions] = useState<BacktestOptions>({
    initialInvestment: '1000',
    tradingFee: '0',
    predictionProbability: '0.5',
    backtestType: 'fixed',
    strategyType: 'long',
  });
  const [errors, setErrors] = useState<Record<keyof BacktestOptions, string>>({
    initialInvestment: '',
    tradingFee: '',
    predictionProbability: '',
    backtestType: '',
    strategyType: '',
  });

  useEffect(() => {
    if (initialOptions) {
      setBacktestOptions({
        ...initialOptions,
        strategyType: initialOptions.strategyType.toLowerCase() as 'long',
        backtestType: initialOptions.backtestType.toLowerCase() as 'fixed' | 'compounded',
      });
    }
  }, [initialOptions]);

  useEffect(() => {
    setSelectedKeys(isOpen ? ['1'] : []);
  }, [isOpen]);

  const handleInputChange = (key: keyof BacktestOptions, value: string) => {
  const normalizedValue = key === 'strategyType' || key === 'backtestType'
    ? value.toLowerCase()
    : value;

  setBacktestOptions(prev => ({ ...prev, [key]: normalizedValue }));
  validateInput(key, normalizedValue);
};


  const validateInput = (key: keyof BacktestOptions, value: string) => {
    let error = '';
    if (key === 'initialInvestment') {
      if (!value.trim()) error = 'Initial investment is required';
      else if (isNaN(Number(value)) || Number(value) < 0)
        error = 'Please enter a valid positive number';
    }
    if (key === 'tradingFee') {
      if (
        value.trim() &&
        (isNaN(Number(value)) || Number(value) < 0 || Number(value) > 1)
      )
        error = 'Please enter a valid trading fee (0-1)';
    }
    if (key === 'predictionProbability') {
      if (!value.trim()) error = 'Prediction probability is required';
      else if (isNaN(Number(value)) || Number(value) < 0 || Number(value) > 1)
        error = 'Please enter a value between 0 and 1';
    }
    setErrors(prev => ({ ...prev, [key]: error }));
  };

  const closeAccordion = () => {
    setSelectedKeys([]);
    onClose();
  };

  const handleSave = () => {
    SAVE_KEYS.forEach(k => validateInput(k, backtestOptions[k]));
    if (SAVE_KEYS.some(k => errors[k])) return;
    onSave(backtestOptions);
    closeAccordion();
  };

  const wrapperRef = useOutsideClickOrScroll<HTMLDivElement>(closeAccordion);

  return (
    <div ref={wrapperRef}>
      <Accordion
        selectedKeys={selectedKeys}
        variant="bordered"
        className="bg-[#F4F4F5] border-[rgba(6, 23, 39, 0.1)]"
        itemClasses={{ base: 'py-0.5' }}
        onSelectionChange={setSelectedKeys}
      >
        <AccordionItem key="1" title="Backtesting Options" aria-label="Backtesting Options">
          <div className="flex flex-col space-y-4">
            <div className="flex items-center gap-2">
              <Input
              label='Initial Investment'
                size="md"
                type="text"
                classNames={{
                  inputWrapper: [
                    'data-[focus=true]:border-none',
                    'border-none',
                    'data-[focus=true]:ring-0',
                    'bg-white',
                  ],
                  input: ['text-black'],
                }}
                value={backtestOptions.initialInvestment}
                onChange={e => handleInputChange('initialInvestment', e.target.value)}
                variant="bordered"
                isInvalid={!!errors.initialInvestment}
                errorMessage={errors.initialInvestment}
              />
              <CustomTooltip items={backtestTooltipItems.initialInvestment} placement="right">
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={20}
                  height={20}
                  className="opacity-70 hover:opacity-100"
                />
              </CustomTooltip>
            </div>

            <div className="flex items-center gap-2">
              <Input
                label='Trading Fee'
                size="md"
                type="number"
                minLength={0}
                maxLength={1}
                classNames={{
                  inputWrapper: [
                    'data-[focus=true]:border-none',
                    'border-none',
                    'data-[focus=true]:ring-0',
                    'bg-white',
                  ],
                  input: ['text-black'],
                }}
                value={backtestOptions.tradingFee}
                onChange={e => handleInputChange('tradingFee', e.target.value)}
                isInvalid={!!errors.tradingFee}
                errorMessage={errors.tradingFee}
              />
              <CustomTooltip items={backtestTooltipItems.tradingFee} placement="right">
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={20}
                  height={20}
                  className="opacity-70 hover:opacity-100"
                />
              </CustomTooltip>
            </div>

            <div className="flex items-center gap-2">
              <Input
                label='Prediction Probability'
                size="md"
                type="text"
                classNames={{
                  inputWrapper: [
                    'data-[focus=true]:border-none',
                    'border-none',
                    'data-[focus=true]:ring-0',
                    'bg-white',
                  ],
                  input: ['text-black'],
                }}
                value={backtestOptions.predictionProbability}
                onChange={e => handleInputChange('predictionProbability', e.target.value)}
                isInvalid={!!errors.predictionProbability}
                errorMessage={errors.predictionProbability}
              />
              <CustomTooltip items={backtestTooltipItems.predictionProbability} placement="right">
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={20}
                  height={20}
                  className="opacity-70 hover:opacity-100"
                />
              </CustomTooltip>
            </div>

            <div className="flex items-center gap-2">
              <Select
                label="Backtest Type"
                variant="bordered"
                style={{ backgroundColor: 'white', borderStyle: 'none' }}
                selectedKeys={[backtestOptions.backtestType.toLowerCase()]}
                onChange={e => handleInputChange('backtestType', e.target.value)}
              >
                <SelectItem key="fixed" value="fixed" className="text-black">
                  Fixed
                </SelectItem>
                <SelectItem key="compounded" value="compounded" className="text-black">
                  Compounded
                </SelectItem>
              </Select>
              <CustomTooltip items={backtestTooltipItems.backtestType} placement="right">
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={20}
                  height={20}
                  className="opacity-70 hover:opacity-100"
                />
              </CustomTooltip>
            </div>

            <div className="flex items-center gap-2">
              <Select
                label="Strategy Type"
                variant="faded"
                style={{ backgroundColor: 'white', borderStyle: 'none' }}
                selectedKeys={[backtestOptions.strategyType]}
                disallowEmptySelection={true}
                onChange={e => handleInputChange('strategyType', e.target.value)}
              >
                <SelectItem key="long" value="long" className="text-black">
                  Long Only
                </SelectItem>
                {/* <SelectItem key="long-and-short" value="long-and-short" className="text-black">
                  Long and Short
                </SelectItem> */}
              </Select>
              <CustomTooltip items={backtestTooltipItems.strategyType} placement="right">
                <Image
                  src="/images/sidebar/info.svg"
                  alt="Info"
                  width={20}
                  height={20}
                  className="opacity-70 hover:opacity-100"
                />
              </CustomTooltip>
            </div>

            <div className="flex justify-end gap-2">
              <Button color="secondary" variant="bordered" onPress={closeAccordion}>
                Cancel
              </Button>
              <Button color="secondary" onPress={handleSave}>
                Save
              </Button>
            </div>
          </div>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
