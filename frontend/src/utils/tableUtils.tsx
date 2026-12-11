import React from 'react';
import Image from 'next/image';
import { CustomTooltip } from '@/components/HeroUI/Tooltip';
import { MetricConfig, TableConfig } from '@/types/metricsConfig';

interface ColumnDefinition {
  key: string;
  label: string;
  className: string;
  renderHeader?: (column: { key: string; label: string }) => React.ReactNode;
  renderCell?: (row: any) => React.ReactNode;
}

export const createTableHeaderWithTooltip = (tableConfig: TableConfig) => {
  return (
    <div className="flex items-center gap-1">
      <h3 className="text-xl text-black font-semibold">
        {tableConfig.title}
      </h3>
      <CustomTooltip
        items={[
          {
            title: tableConfig.title,
            description: tableConfig.description,
          },
        ]}
      >
        <div className="cursor-help">
          <Image
            src="/images/sidebar/info.svg"
            alt="Info"
            width={20}
            height={20}
            className="opacity-70 hover:opacity-100"
          />
        </div>
      </CustomTooltip>
    </div>
  );
};

export const createMetricColumnsWithTooltips = (
  tableConfig: TableConfig,
  columnKeys: { key: string; label?: string }[],
  getMetricByName: (name: string) => MetricConfig | undefined
): ColumnDefinition[] => {
  return columnKeys.map(({key, label}) => {
    if (key === 'name') {
      return {
        key: 'name',
        label: 'NAME',
        className: 'text-left w-1/3',
        renderCell: (row: any) => {
          const metric = getMetricByName(row.name);
          if (!metric) return row.name;

          return (
            <div className="flex items-center gap-1">
              <span>{row.name}</span>
              <CustomTooltip items={[{
                title: metric.headerTooltip.title,
                description: metric.headerTooltip.description,
              }]}>
                <div className="cursor-help">
                  <Image
                    src="/images/sidebar/info.svg"
                    alt="Info"
                    width={16}
                    height={16}
                    className="opacity-70 hover:opacity-100"
                  />
                </div>
              </CustomTooltip>
            </div>
          );
        },
      };
    } else {
      return {
        key,
        label: label ?? key
          .replace(/([a-z])([A-Z])/g, '$1 $2')
          .toUpperCase(),
        className: 'text-left w-1/3',
        renderCell: (row: any) => {
          const metric = getMetricByName(row.name);
          if (!metric) return row[key];

          return (
            <div className="flex items-center gap-1">
              <span>{row[key]}</span>
              <CustomTooltip
                items={[
                  {
                    title: `${row.name} (${key})`,
                    description: metric.cellTooltip.description,
                  },
                ]}
              >
                <div className="cursor-help">
                  <Image
                    src="/images/sidebar/info.svg"
                    alt="Info"
                    width={16}
                    height={16}
                    className="opacity-70 hover:opacity-100"
                  />
                </div>
              </CustomTooltip>
            </div>
          );
        },
      };
    }
  });
};

export const createFinancialMetricsColumns = (tableConfig: TableConfig): ColumnDefinition[] => {
  const getMetricByName = (name: string) => {
    const metricKeyMap: Record<string, string> = {
      "Ending Value": "ending_value",
      "Activity Adjusted Value": "activity_adjusted_value",
      "Sharpe Ratio": "sharp_ratio"
    };

    const key = metricKeyMap[name];
    return key ? tableConfig.metrics.find((m) => m.key === key) : undefined;
  };

  return createMetricColumnsWithTooltips(
    tableConfig,
    [
      { key: 'name' },
      { key: 'buyAndHold' },
      { key: 'model', label: 'AI MODEL' }
    ],
    getMetricByName
  );
};

export const createActivityColumns = (tableConfig: TableConfig): ColumnDefinition[] => {
  const getMetricByName = (name: string) => {
    const metricKeyMap: Record<string, string> = {
      "Buy Days": "buy_days",
      "Sell Days": "sell_days",
      "Dollars Risked": "dollars_risked",
      "Buy Activity": "buy_activity"
    };

    const key = metricKeyMap[name];
    return key ? tableConfig.metrics.find((m) => m.key === key) : undefined;
  };

  return createMetricColumnsWithTooltips(
    tableConfig,
    [
      { key: 'name' },
      { key: 'buyAndHold' },
      { key: 'model', label: 'AI MODEL' }
    ],
    getMetricByName
  );
};

export const createClassificationMetricsColumns = (tableConfig: TableConfig): ColumnDefinition[] => {
  const getMetricByName = (name: string) => {
    const metricKeyMap: Record<string, string> = {
      "Accuracy": "accuracy",
      "Recall": "recall",
      "Precision": "precision",
      "F1 Score": "f1_score",
      "AUC-ROC": "auc_roc"
    };

    const key = metricKeyMap[name];
    return key ? tableConfig.metrics.find((m) => m.key === key) : undefined;
  };

  return createMetricColumnsWithTooltips(
    tableConfig,
    [
      { key: 'name' },
      { key: 'inSample' },
      { key: 'outSample', label: 'OUT-OF-SAMPLE' }
    ],
    getMetricByName
  );
};