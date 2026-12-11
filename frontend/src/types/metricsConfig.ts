export interface MetricConfig {
  key: string;
  label: string;
  headerTooltip: {
    title: string;
    description: string;
  };
  cellTooltip: {
    title?: string;
    description: string;
  };
  widthClass: string;
}

export interface TableConfig {
  id: string;
  title: string;
  description: string;
  metrics: MetricConfig[];
}

export const financialMetricsTableConfig: TableConfig = {
  id: "financial-metrics",
  title: "Financial Metrics",
  description: "Summarizes how the model performed financially, showing returns, efficiency, and risk-adjusted results.",
  metrics: [
    {
      key: "ending_value",
      label: "Ending Value",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Ending Value",
        description: "The final value of your investment at the end of the backtest, based on model trades."
      },
      cellTooltip: {
        description: "The final value of your investment at the end of the backtest, based on model trades."
      }
    },
    {
      key: "activity_adjusted_value",
      label: "Activity Adjusted Value",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Activity Adjusted Value",
        description: "Ending Value divided by Buy Activity. Shows how much return was generated per unit of trading—higher is better."
      },
      cellTooltip: {
        description: "Ending Value divided by Buy Activity. Shows how much return was generated per unit of trading—higher is better."
      }
    },
    {
      key: "sharp_ratio",
      label: "Sharpe Ratio",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Sharpe Ratio",
        description: "Shows how much return the model generated per unit of risk. Higher is better for risk-adjusted performance."
      },
      cellTooltip: {
        description: "Shows how much return the model generated per unit of risk. Higher is better for risk-adjusted performance."
      }
    }
  ]
};

export const activityTableConfig: TableConfig = {
  id: "activity",
  title: "Activity",
  description: "Shows how often and how aggressively the model traded during the backtest.",
  metrics: [
    {
      key: "buy_days",
      label: "Buy Days",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Buy Days",
        description: "Number of days the model issued a buy signal."
      },
      cellTooltip: {
        description: "Number of days the model issued a buy signal."
      }
    },
    {
      key: "sell_days",
      label: "Sell Days",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Sell Days",
        description: "Number of days the model did not buy or exited a trade, depending on your strategy type."
      },
      cellTooltip: {
        description: "Number of days the model did not buy or exited a trade, depending on your strategy type."
      }
    },
    {
      key: "dollars_risked",
      label: "Dollars Risked",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Dollars Risked",
        description: "Total amount of capital exposed to trades during the backtest."
      },
      cellTooltip: {
        description: "Total amount of capital exposed to trades during the backtest."
      }
    },
    {
      key: "buy_activity",
      label: "Buy Activity",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Buy Activity",
        description: "Percentage of days the model entered a buy trade."
      },
      cellTooltip: {
        description: "Percentage of days the model entered a buy trade."
      }
    }
  ]
};

export const classificationMetricsTableConfig: TableConfig = {
  id: "classification-metrics",
  title: "Classification Metrics",
  description: "Measures how well the model predicted price direction using classification metrics.",
  metrics: [
    {
      key: "accuracy",
      label: "Accuracy",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Accuracy",
        description: "Percentage of total up/down predictions that were correct."
      },
      cellTooltip: {
        description: "Percentage of total up/down predictions that were correct."
      }
    },
    {
      key: "recall",
      label: "Recall",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Recall",
        description: "Of all actual \"up\" days, how many the model correctly predicted."
      },
      cellTooltip: {
        description: "Of all actual \"up\" days, how many the model correctly predicted."
      }
    },
    {
      key: "precision",
      label: "Precision",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Precision",
        description: "Of all \"up\" predictions the model made, how many were correct."
      },
      cellTooltip: {
        description: "Of all \"up\" predictions the model made, how many were correct."
      }
    },
    {
      key: "f1_score",
      label: "F1 Score",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "F1 Score",
        description: "Balanced score combining precision and recall. Useful when data is imbalanced."
      },
      cellTooltip: {
        description: "Balanced score combining precision and recall. Useful when data is imbalanced."
      }
    },
    {
      key: "auc_roc",
      label: "AUC-ROC",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "AUC-ROC",
        description: "Shows how well the model separates up from down days across all confidence levels. A score of 1.0 means perfect separation, while 0.5 means no better than random guessing."
      },
      cellTooltip: {
        description: "Shows how well the model separates up from down days across all confidence levels. A score of 1.0 means perfect separation, while 0.5 means no better than random guessing."
      }
    }
  ]
};
