export interface MetricConfig {
    key: string;
    label: string;
    headerTooltip: {
        title: string;
        description: string;
    };
    cellTooltip: {
        title?: string,
        description: string;
    };
    widthClass: string;
}

export const classificationMetricsTableTooltip = {
  title: "Classification Metrics",
  description: "Measures how well the model predicted price direction using classification metrics."
};

export const classificationMetricsConfig: MetricConfig[] = [
    {
      key: "accuracy",
      label: "Accuracy",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Accuracy",
        description: "Percentage of total up/down predictions that were correct."
      },
      cellTooltip: {
        description:
          "Percentage of total up/down predictions that were correct, at this threshold."
      }
    },
    {
      key: "recall",
      label: "Recall",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Recall",
        description:
          `Of all actual "up" days, how many the model correctly predicted.`
      },
      cellTooltip: {
        description:
          `Of all actual "up" days, how many the model correctly predicted, at this threshold.`
      }
    },
    {
      key: "precision",
      label: "Precision",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "Precision",
        description:
          `Of all "up" predictions the model made, how many were correct.`
      },
      cellTooltip: {
        description:
          `Of all "up" predictions the model made, how many were correct, at this threshold.`
      }
    },
    {
      key: "f1_score",
      label: "F1 Score",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "F1 Score",
        description:
          "Balanced score combining precision and recall. Useful when data is imbalanced."
      },
      cellTooltip: {
        description:
          "Harmonic mean of precision and recall. Good when classes are imbalanced."
      }
    },
    {
      key: "auc_roc",
      label: "AUC-ROC",
      widthClass: "w-1/3",
      headerTooltip: {
        title: "AUC-ROC",
        description:
          `Shows how well the model separates up from down days across all confidence levels.`
      },
      cellTooltip: {
        description:
          `Across all thresholds: 1.0 is perfect separation, 0.5 is random.`
      }
    },
  ];