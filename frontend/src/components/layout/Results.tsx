import React, { useState, useEffect, useMemo } from 'react';
import { Table } from '../HeroUI/Table';
import { Button, ButtonGroup } from '../HeroUI/Button/Button';
import EChartsLineChart from '../recharts/LineChart';
import FeatureImportanceChart from '../charts/FeatureImportanceChart';
import { useRecipeStore } from '@/store/useRecipeStore';
import { ProgressTable } from '../HeroUI/Table/ProgressTable';
import {Select, SelectItem} from '../HeroUI/Select/Select';
import BacktestModalExample from '../HeroUI/BacktestModal/BacktestModalExample';
import {
  financialMetricsTableConfig,
  activityTableConfig,
  classificationMetricsTableConfig,
} from '@/types/metricsConfig';

import {
  createTableHeaderWithTooltip,
  createFinancialMetricsColumns,
  createActivityColumns,
  createClassificationMetricsColumns,
} from '@/utils/tableUtils';


interface SummaryModelData {
  accuracy: number;
  model_value: number;
  buy_hold_value: number;
}

interface SummaryTickerData {
  models: {
    [key: string]: SummaryModelData;
  };
}

interface ApiSummaryData {
  [ticker: string]: SummaryTickerData;
}

export default function Results() {
  const { apiResponse } = useRecipeStore();
  const [viewMode, setViewMode] = useState<'summary' | 'detailed'>('summary');
  const [selectedStock, setSelectedStock] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [isSelectionTransition, setIsSelectionTransition] = useState(false);
  const stocks = useMemo(() => Object.keys(apiResponse?.data?.stocks || {}), [apiResponse]);
  const stockData = apiResponse?.data?.stocks?.[selectedStock] || { models: {} };
  const modelData = stockData?.models?.[selectedModel] || {
    equity_curve: {
      chart_data: {
        dates: [],
        buy_and_hold: {
          values: []
        },
        model: {
          values: []
        }
      },
      metrics: {
        buy_and_hold: {
          ending_value: 0,
          activity_adjusted_value: 0,
          sharp_ratio: 0
        },
        model: {
          ending_value: 0,
          activity_adjusted_value: 0,
          sharp_ratio: 0
        }
      }
    },
    metrics: {
      in_sample: {
        accuracy: 0,
        recall: 0,
        f1_score: 0,
        auc_roc: 0,
        precision: 0
      },
      out_of_sample: {
        accuracy: 0,
        recall: 0,
        f1_score: 0,
        auc_roc: 0,
        precision: 0
      }
    },
    activity: {
      buy_and_hold: {
        buy_days: 0,
        sell_days: 0,
        dollars_risked: 0,
        buy_activity: 0
      },
      model: {
        buy_days: 0,
        sell_days: 0,
        dollars_risked: 0,
        buy_activity: 0
      }
    }
  };

  const equityCurveColumns = useMemo(
    () => createFinancialMetricsColumns(financialMetricsTableConfig),
    []
  );
  
  const activityColumns = useMemo(
    () => createActivityColumns(activityTableConfig),
    []
  );
  
  const classificationMetricsColumns = useMemo(
    () =>
      createClassificationMetricsColumns(classificationMetricsTableConfig),
    []
  );

  const chartData = useMemo(() => {
    return modelData.equity_curve.chart_data.dates.map((date: string, index: number) => ({
      date,
      'Buy and Hold': modelData.equity_curve.chart_data.buy_and_hold.values[index],
      'AI Model': modelData.equity_curve.chart_data.model.values[index]
    }));
  }, [modelData]);
  
  const memoizedChartLines = useMemo(()=> [
      { dataKey: 'Buy and Hold', stroke: '#800080' },
      { dataKey: 'AI Model', stroke: '#DDA0DD' }
    ]
  , [])

  const equityCurveData = useMemo(() => {
    const formatNumber = (num: number) =>
      num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  
    return [
      {
        id: 1,
        name: 'Ending Value',
        buyAndHold: `$${formatNumber(modelData.equity_curve.metrics.buy_and_hold.ending_value)}`,
        model: `$${formatNumber(modelData.equity_curve.metrics.model.ending_value)}`
      },
      {
        id: 2,
        name: 'Activity Adjusted Value',
        buyAndHold: `$${formatNumber(modelData.equity_curve.metrics.buy_and_hold.activity_adjusted_value)}`,
        model: `$${formatNumber(modelData.equity_curve.metrics.model.activity_adjusted_value)}`
      },
      {
        id: 3,
        name: 'Sharpe Ratio',
        buyAndHold: formatNumber(modelData.equity_curve.metrics.buy_and_hold.sharp_ratio),
        model: formatNumber(modelData.equity_curve.metrics.model.sharp_ratio)
      }
    ];
  }, [modelData]);
  
  const classificationMetricsData = useMemo(() => {
    return [
      {
        id: 1,
        name: 'Accuracy',
        inSample: `${(modelData.metrics.in_sample.accuracy * 100).toFixed(1)}%`,
        outSample: `${(modelData.metrics.out_of_sample.accuracy * 100).toFixed(1)}%`
      },
      {
        id: 2,
        name: 'Recall',
        inSample: `${(modelData.metrics.in_sample.recall * 100).toFixed(1)}%`,
        outSample: `${(modelData.metrics.out_of_sample.recall * 100).toFixed(1)}%`
      },
      {
        id: 5,
        name: 'Precision',
        inSample: `${(modelData.metrics.in_sample.precision * 100).toFixed(1)}%`,
        outSample: `${(modelData.metrics.out_of_sample.precision * 100).toFixed(1)}%`
      },
      {
        id: 3,
        name: 'F1 Score',
        inSample: `${(modelData.metrics.in_sample.f1_score * 100).toFixed(1)}%`,
        outSample: `${(modelData.metrics.out_of_sample.f1_score * 100).toFixed(1)}%`
      },
      {
        id: 4,
        name: 'AUC-ROC',
        inSample: `${(modelData.metrics.in_sample.auc_roc * 100).toFixed(1)}%`,
        outSample: `${(modelData.metrics.out_of_sample.auc_roc * 100).toFixed(1)}%`
      },
      
    ];
  }, [modelData]);

  const activityData = useMemo(() => {
    const formatNumber = (num: number) =>
      num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formatInteger = (num: number) =>
      num.toLocaleString('en-US'); 
    return [
      {
        id: 1,
        name: 'Buy Days',
        buyAndHold: formatInteger(modelData.activity.buy_and_hold.buy_days),
        model: formatInteger(modelData.activity.model.buy_days)
      },
      {
        id: 2,
        name: 'Sell Days',
        buyAndHold: formatInteger(modelData.activity.buy_and_hold.sell_days),
        model: formatInteger(modelData.activity.model.sell_days)
      },
      {
        id: 3,
        name: 'Dollars Risked',
        buyAndHold: `$${formatNumber(modelData.activity.buy_and_hold.dollars_risked)}`,
        model: `$${formatNumber(modelData.activity.model.dollars_risked)}`
      },
      {
        id: 4,
        name: 'Buy Activity',
        buyAndHold: `${formatNumber(modelData.activity.buy_and_hold.buy_activity)}%`,
        model: `${formatNumber(modelData.activity.model.buy_activity)}%`
      }
    ];
  }, [modelData]);
  
  const progressData = useMemo(() => {
    if (!apiResponse?.data?.summary) return [];
    const formatTwoDecimals = (num: number) => Math.round(num * 100) / 100;
    return Object.entries(apiResponse.data.summary as ApiSummaryData).flatMap(([ticker, tickerData]) => 
      Object.entries(tickerData.models).map(([modelName, modelData]) => ({
        id: `${ticker}-${modelName}`,
        ticker,
        model: modelName,
        accuracy: modelData.accuracy * 100,
        modelValue: formatTwoDecimals(modelData.model_value),
        buyAndHoldValue: formatTwoDecimals(modelData.buy_hold_value)
      }))
    );
  }, [apiResponse]);

  interface FeatureData {
    percentage: number;
  }

  const featureImportanceData = useMemo(() => {
    if (!apiResponse?.data?.feature_importance || !selectedStock || !selectedModel) {
      return [];
    }

    const tickerData = apiResponse.data.feature_importance[selectedStock];
    if (!tickerData || !tickerData[selectedModel]) {
      return [];
    }

    return Object.entries(tickerData[selectedModel] as Record<string, FeatureData>).map(([feature, data]) => ({
      name: feature,
      value: data.percentage 
    }));
  }, [apiResponse, selectedStock, selectedModel]);

  useEffect(() => {
    if (stocks.length > 0 && !selectedStock) {
      setSelectedStock(stocks[0]);
      const models = Object.keys(apiResponse.data.stocks[stocks[0]].models);
      if (models.length > 0) {
        setSelectedModel(models[0]);
      }
    }
  }, [apiResponse, selectedStock, stocks]);

  const handleRowClick = (row: { id: string; ticker: string; model: string }) => {
    setSelectedStock(row.ticker);       
    setSelectedModel(row.model);         
    setViewMode('detailed');             
  };
  if (!apiResponse || !apiResponse.data) {
    return (
      <div className="flex justify-center items-center h-screen text-black text-lg">
        No results available
      </div>
    );
  }
  
  if (isSelectionTransition || (!selectedStock || !selectedModel)) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-2 border-t-purple-600 border-purple-200 rounded-full animate-spin"></div>
          <p className="text-gray-600">Loading selection...</p>
        </div>
      </div>
    );
  }

  // const equityCurveColumns = [
  //   { key: 'name', label: 'NAME', className: 'text-left w-1/3' },
  //   { key: 'buyAndHold', label: 'BUY AND HOLD', className: 'text-left w-1/3' },
  //   { key: 'model', label: 'AI MODEL', className: 'text-left w-1/3' }
  // ];

  // const classificationMetricsColumns = [
  //   { key: 'name', label: 'NAME', className: 'text-left w-1/3' },
  //   { key: 'inSample', label: 'IN-SAMPLE', className: 'text-left w-1/3' },
  //   { key: 'outSample', label: 'OUT-OF-SAMPLE', className: 'text-left w-1/3' }
  // ];

  // const activityColumns = [
  //   { key: 'name', label: 'NAME', className: 'text-left w-1/3' },
  //   { key: 'buyAndHold', label: 'BUY AND HOLD', className: 'text-left w-1/3' },
  //   { key: 'model', label: 'AI MODEL', className: 'text-left w-1/3' }
  // ];

  return (
    <div className="mt-8 w-full">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 ml-4">Results</h2>

      <div className="grid grid-cols-[1fr_2fr_1fr_1fr] gap-2 mb-4 w-[95%] ml-4">
        <div className="bg-gray-100 rounded-lg p-0.5 flex items-center justify-center h-16 mt-2.5 ">
          <ButtonGroup className="w-full h-full">
            <Button
              color={viewMode === 'summary' ? 'primary' : 'secondary'}
              onPress={() => setViewMode('summary')}
              variant="flat"
              className={`w-full h-full text-sm py-1 px-1 transition-all duration-200 
                ${viewMode === 'summary'
                ? 'bg-white text-gray-900 shadow-sm font-semibold'
                : 'bg-transparent text-gray-500 hover:text-gray-700'
                } first:rounded-l-lg last:rounded-r-lg`}
            >
              Summary
            </Button>
            <Button
              color={viewMode === 'detailed' ? 'primary' : 'secondary'}
              onPress={() => setViewMode('detailed')}
              variant="flat"
              className={`w-full h-full text-sm transition-all duration-200 ${viewMode === 'detailed'
                ? 'bg-white text-gray-900 shadow-sm font-semibold'
                : 'bg-transparent text-gray-500 hover:text-gray-700'
                }first:rounded-l-lg last:rounded-r-lg`}
            >
              Detailed
            </Button>
          </ButtonGroup>
        </div>
                <div className="col-start-2 col-end-3">
        <BacktestModalExample />
                </div>

                {viewMode !== 'summary' ? (
      <div className="rounded-lg p-2">
        <Select
          label="Ticker"
          size="lg"
          value={selectedStock}
          selectionMode="single"
          disallowEmptySelection={true}
          placeholder={selectedStock || "Select Ticker"}
          onChange={(e) => {
            const newStock = e.target.value;
            setIsSelectionTransition(true);
            setSelectedStock(newStock);
            const stockModels = apiResponse?.data?.stocks?.[newStock]?.models;
            if (stockModels) {
              const models = Object.keys(stockModels);
              if (models.length > 0) {
                setSelectedModel(models[0]);
              }
            }
            setTimeout(() => setIsSelectionTransition(false), 300);
          }}
          className="text-sm text-gray-400 border-none w-full focus:outline-none"
        >
          {stocks.map((stock) => (
            <SelectItem key={stock} value={stock} className="text-gray-600">
              {stock}
            </SelectItem>
          ))}
        </Select>
      </div>
    ) : (
      <div className="rounded-lg p-2 invisible">{/* Placeholder */}</div>
    )}
    {viewMode !== 'summary' ? (
      <div className="rounded-lg p-2">
        <Select
          label="AI Model"
          size="lg"
          selectionMode="single"
          disallowEmptySelection={true}
          value={selectedModel}
          placeholder={selectedModel || "Select Model"}
          onChange={(e) => {
            setIsSelectionTransition(true);
            setSelectedModel(e.target.value);
            setTimeout(() => setIsSelectionTransition(false), 300);
          }}
          className="text-sm text-gray-400 border-none w-full focus:outline-none"
        >
          {Object.keys(stockData.models).map((model) => (
            <SelectItem key={model} value={model} className="text-gray-600">
              {model}
            </SelectItem>
          ))}
        </Select>
      </div>
    ) : (
      <div className="rounded-lg p-2 invisible">{/* Placeholder */}</div>
    )}
  </div>
      {viewMode === 'summary' ? (
        <div className="bg-white rounded-lg p-6">
          {/* <h3 className="text-xl text-black font-semibold mb-4">Model Performance Summary</h3> */}
          <ProgressTable data={progressData} onRowClick={handleRowClick}/>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-lg mb-4">
            <div className="relative w-[97%] h-[400px] px-4">
              <EChartsLineChart
                data={chartData}
                xAxisKey="date"
                lines={memoizedChartLines}
                height={400}
              />
            </div>
          </div>
          <div className="bg-white rounded-lg ml-4 mt-6 mb-6 w-[95%]">
            <Table
              topContent={createTableHeaderWithTooltip(financialMetricsTableConfig)}
              columns={equityCurveColumns}
              data={equityCurveData}
              renderCell={(item, columnKey) => {
                if (columnKey === 'name') {
                  const colDef = equityCurveColumns.find(c => c.key === 'name');
                  return colDef?.renderCell
                    ? colDef.renderCell(item)
                    : String(item.name);
                }
                return String((item as Record<string, unknown>)[columnKey] ?? '-');
              }}
              variant="striped"
              className='text-black bg-white rounded-lg'
            />
          </div>
          <div className="bg-white rounded-lg ml-4 mt-6 mb-6 w-[95%]">
            <Table
              topContent={createTableHeaderWithTooltip(activityTableConfig)}
              columns={activityColumns}
              data={activityData}
              renderCell={(item, columnKey) => {
                if (columnKey === 'name') {
                  const colDef = activityColumns.find(c => c.key === 'name');
                  return colDef?.renderCell
                    ? colDef.renderCell(item)
                    : String(item.name);
                }
                return String((item as Record<string, unknown>)[columnKey] ?? '-');
              }}
              variant="striped"
              className='text-black bg-white rounded-lg'
            />
          </div>
          <div className="bg-white rounded-lg ml-4 mt-6 mb-6 w-[95%]">
            <Table
              topContent={createTableHeaderWithTooltip(classificationMetricsTableConfig)}
              columns={classificationMetricsColumns}
              data={classificationMetricsData}
              renderCell={(item, columnKey) => {
                if (columnKey === 'name') {
                  const colDef = classificationMetricsColumns.find(c => c.key === 'name');
                  return colDef?.renderCell
                    ? colDef.renderCell(item)
                    : String(item.name);
                }
                return String((item as Record<string, unknown>)[columnKey] ?? '-');
              }}
              variant="striped"
              className='text-black bg-white rounded-lg'
            />
          </div>
          {featureImportanceData.length > 0 && (
            <div className="bg-white rounded-lg ml-1 mt-4 mb-6 w-[97%] p-4">
              <FeatureImportanceChart data={featureImportanceData} height="400px" />
            </div>
          )}
        </>
      )}
    </div>
  );
}