'use client';

import { useState, useEffect } from 'react';
import BacktestModal, { BacktestOptions } from './BacktestModal';
import { BacktestResponse } from '@/store/backtestStore';
import { useRecipeStore } from '@/store/useRecipeStore';

interface BacktestModalExampleProps {
  currentBacktest?: BacktestResponse | null;
}

export default function BacktestModalExample({
  currentBacktest,
}: BacktestModalExampleProps) {
  const [isOpen, setIsOpen] = useState(false);
  const {
    initialInvestment,
    tradingFee,
    probThreshold,
    backtestType,
    strategyType,
    setInitialInvestment,
    setTradingFee,
    setProbThreshold,
    setBacktestType,
    setStrategyType,
  } = useRecipeStore();

  const [backtestOptions, setBacktestOptions] = useState<BacktestOptions>({
    initialInvestment,
    tradingFee,
    predictionProbability: probThreshold,
    backtestType: backtestType || 'fixed',
    strategyType: strategyType || 'Long',
  });

  useEffect(() => {
    setBacktestOptions(prev => ({
      ...prev,
      initialInvestment,
      tradingFee,
      predictionProbability: probThreshold,
      backtestType,
      strategyType
    }));
  }, [initialInvestment, tradingFee, probThreshold, backtestType, strategyType]);

  useEffect(() => {
    if (currentBacktest?.backtest_result?.trading_parameters) {
      const tradingParams =
        currentBacktest.backtest_result.trading_parameters;
      const newOptions: BacktestOptions = {
        initialInvestment:
          tradingParams.initial_investment?.toString() || initialInvestment,
        tradingFee:
          tradingParams.trading_fee?.toString() || tradingFee,
        predictionProbability:
          tradingParams.prob_threshold?.toString() || probThreshold,
        backtestType: tradingParams.backtest_type || 'fixed',
        strategyType: tradingParams.strategy_type || 'Long',
      };
      setBacktestOptions(newOptions);

      setInitialInvestment(newOptions.initialInvestment);
      setTradingFee(newOptions.tradingFee);
      setProbThreshold(newOptions.predictionProbability);
      setBacktestType(newOptions.backtestType);
      setStrategyType(newOptions.strategyType);
    }
  }, [currentBacktest]);

  const handleOpen = () => setIsOpen(true);
  const handleClose = () => setIsOpen(false);

  const handleSave = (options: BacktestOptions) => {
    setBacktestOptions(options);
    
    setInitialInvestment(options.initialInvestment);
    setTradingFee(options.tradingFee);
    setProbThreshold(options.predictionProbability);
    setBacktestType(options.backtestType);
    setStrategyType(options.strategyType);
    
    handleClose();
  };

  return (
      <div className="mt-[0.6rem] ml-[2.3rem] min-h-[72px] w-[94%] relative"         
      onClick={handleOpen}
      >
        <div className="absolute w-[94%] mx-auto z-[90]">
        <BacktestModal
          isOpen={isOpen}
          onClose={handleClose}
          onSave={handleSave}
          initialOptions={backtestOptions}
        />
        </div>
        
     </div>
  );
}
