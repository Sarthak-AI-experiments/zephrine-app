import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { BarChart } from 'echarts/charts';
import { CanvasRenderer } from 'echarts/renderers';
import { UniversalTransition } from 'echarts/features';

echarts.use([GridComponent, TooltipComponent, BarChart, CanvasRenderer, UniversalTransition]);

interface FeatureData {
  name: string;
  value: number;
}

interface FeatureImportanceChartProps {
  data: FeatureData[];
  height?: string;
  width?: string;
}

const FeatureImportanceChart: React.FC<FeatureImportanceChartProps> = ({
  data,
  height = '300px',
  width = '100%'
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (chartRef.current) {
      if (!chartInstance.current) {
        chartInstance.current = echarts.init(chartRef.current);
      }

      const sortedData = [...data].sort((a, b) => a.value - b.value);
      const names = sortedData.map(item => item.name);
      const values = sortedData.map(item => item.value);

      const colors = [
       
        '#E9D5FF',
        '#C084FC',
        '#A855F7',
        '#9333EA',
        '#6B21A8'
      ];

      const assignedColors = sortedData.map((_, index) =>
        colors[index % colors.length]
      );

      const option: echarts.EChartsCoreOption = {
        title: {
          text: 'Feature Importance',
          left: 'left',
          textStyle: {
            fontSize: 22,
            fontWeight: 'bold',
            color: '#333'
          }
        },
        grid: {
          top: '15%',
          left: '2%',
          right: '20%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'value',
          axisLabel: {
            formatter: '{value}%',
            color: '#666',
            fontSize: 12
          },
          splitLine: { show: false }
        },
        yAxis: {
          type: 'category',
          data: names,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: '#333',
            fontWeight: 'bold',
            fontSize: 14,
          }
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' }
        },
        series: [
          {
            name: 'Feature Importance',
            type: 'bar',
            data: values.map((value, index) => ({
              value,
              itemStyle: {
                color: assignedColors[index],
                borderRadius: [6, 6, 6, 6]
              }
            })),
            label: {
              show: true,
              position: 'right',
              formatter: '{c}%',
              color: '#333',
              fontSize: 14,
              fontWeight: 'bold'
            },
            barWidth: '90%',
            barCategoryGap: '15%',
            animationDuration: 500,
            animationEasing: 'cubicOut'
          }
        ]
      };

      chartInstance.current.setOption(option);
    }

    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
        chartInstance.current = null;
      }
    };
  }, [data]);

  useEffect(() => {
    const handleResize = () => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div 
      ref={chartRef} 
      style={{
        height,
        width,
        borderRadius: '14px',
        boxShadow: '0 1px 8px rgba(0, 0, 0, 0.07',
        padding: '12px',
        backgroundColor: '#fff'
      }}
    />
  );
};

export default FeatureImportanceChart;
