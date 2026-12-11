import React from 'react';
import { TooltipItem } from '..';

export const timeDetailsItems: TooltipItem[] = [
    {
        title: "Time Granularity",
        description: "Choose the time interval for historical data, such as hourly or daily."
    },

    {
        title: "Prediction Horizon",
        description: (
            <ul className="list-disc pl-5 space-y-1">
              <li>
                If set to <strong>1 (daily)</strong>, it predicts the next day’s close direction.
              </li>
              <li>
                If set to <strong>3 (daily)</strong>, it predicts the direction of the next 3-day bar.
              </li>
              <li>
                If set to <strong>6 (hourly)</strong>, it predicts the next 6-hour price direction.
              </li>
              <li>
                Higher values help capture broader trends.
              </li>
            </ul>
          )
    }
]