import React, { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import {
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
} from "echarts/components";
import { LineChart } from "echarts/charts";
import { UniversalTransition } from "echarts/features";
import { CanvasRenderer } from "echarts/renderers";
import { format } from "date-fns";
import "./LineChart.css";

echarts.use([
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  LineChart,
  CanvasRenderer,
  UniversalTransition,
]);

export interface LineChartProps {
  data: Array<{ [key: string]: string | number }>;
  lines: Array<{
    dataKey: string;
    stroke?: string;
  }>;
  xAxisKey?: string;
  height?: number | string;
  showLegend?: boolean;
  showTooltip?: boolean;
}

const debounce = <T extends (...args: any[]) => void>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: number;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = window.setTimeout(() => {
      func(...args);
    }, wait);
  };
};

const EChartsLineChart: React.FC<LineChartProps> = ({
  data,
  lines,
  xAxisKey = "name",
  showLegend = true,
  showTooltip = true,
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;
    const chartInstance = echarts.init(chartRef.current, null, {
      renderer: "canvas",
      useDirtyRect: true,
    });

    const xAxisData = data.map((item) => new Date(item[xAxisKey]));

    const startDate = new Date(
      Math.min(...xAxisData.map((date) => date.getTime()))
    );
    const endDate = new Date(
      Math.max(...xAxisData.map((date) => date.getTime()))
    );
    const isOneYearPeriod = endDate.getFullYear() === startDate.getFullYear();

    const formattedXAxisData = xAxisData.map((date) => {
      return isOneYearPeriod
        ? format(date, "dd MMM")
        : format(date, "MMM yyyy");
    });

    // const isValuesSame = data.every(
    //   item => item[lines[0].dataKey] === item[lines[1].dataKey]
    // )

    // isValuesSame ? [
    // ['#555555', '#555555'],
    // ['#aaaaaa', '#aaaaaa']
    // ]:

    const colorSchemes = [
      ["#7F56D9", "#7F56D9"],
      ["#86D9B9", "#86D9B9"],
    ];
    const series = lines.map((lineConfig, index) => {
      const [primaryColor, secondaryColor] =
        colorSchemes[index % colorSchemes.length];
      return {
        name: lineConfig.dataKey,
        type: "line",
        smooth: false,
        symbol: "none",
        itemStyle: {
          color: primaryColor,
          borderColor: "#fff",
          borderWidth: 3,
        },
        emphasis: {
          focus: "series",
          itemStyle: {
            color: primaryColor,
            borderColor: "#fff",
            borderWidth: 4,
            shadowBlur: 25,
            shadowColor: secondaryColor,
          },
          lineStyle: { width: 2.5 },
        },
        // areaStyle: {
        //   color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        //     { offset: 0, color: primaryColor },
        //     { offset: 1, color: secondaryColor }
        //   ]),
        //   opacity: 0.03
        // },
        lineStyle: {
          width: 2,
          color: primaryColor,
        },
        effect: {
          show: true,
          trailLength: 0.4,
          symbol: "circle",
          symbolSize: 12,
          color: secondaryColor,
        },
        markPoint: {
          symbol: "circle",
          symbolSize: 20,
          itemStyle: {
            color: secondaryColor,
            shadowBlur: 30,
            shadowColor: secondaryColor,
          },
          animationDuration: 800,
        },
        data: data.map((item, idx) => ({
          value: item[lineConfig.dataKey],
          symbolRotate: Math.sin(idx / 3) * 30,
          itemStyle: {
            animationDelay: idx * 80,
            animationEasing: "bounceOut",
          },
        })),
        animationDuration: 800,
        animationEasing: "cubicOut",
      };
    });

    const totalLabels = formattedXAxisData.length;
    const startIndex = 0;
    const endIndex = totalLabels - 1;
    const midIndex1 = Math.floor(totalLabels / 3);
    const midIndex2 = Math.floor((2 * totalLabels) / 3);

    const option: echarts.EChartsCoreOption = {
      title: {
        left: "1%",
        top: "20",
        text: "Equity Curve",
        textStyle: {
          fontSize: 20,
          fontWeight: "bold",
          color: "#333",
        },
      },
      tooltip: showTooltip
        ? {
            trigger: "axis",
            backgroundColor: "rgba(50, 50, 50, 0.85)",
            borderColor: "#fff",
            borderWidth: 2,
            textStyle: { color: "#fff" },
            axisPointer: {
              type: "cross",
              label: { backgroundColor: "#6a7985" },
            },
            transitionDuration: 0.3,
            formatter: function (params: any[]) {
              return params
                .map(
                  (item) =>
                    `${item.marker} ${item.seriesName}: $${parseFloat(
                      item.value
                    ).toFixed(2)}`
                )
                .join("<br/>");
            },
          }
        : undefined,
      legend: showLegend
        ? {
            bottom: "3%",
            left: "center",
            orient: "horizontal",
            textStyle: {
              color: "#535862",
              fontSize: "12px",
              fontFamily: "Inter",
            },
            data: lines.map((line) => line.dataKey),
            itemGap: 20,
            icon: "circle",
          }
        : undefined,
      // toolbox: {
      //   feature: {
      //     saveAsImage: { title: 'Equity Curve' }
      //   }
      // },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "12%",
        top: "25%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        axisTick: {
          show: false,
        },
        boundaryGap: false,
        min: 0,
        max: totalLabels - 1,
        data: formattedXAxisData,
        axisLine: { show: false, lineStyle: { color: "#8A2BE2", width: 2 } },
        axisLabel: {
          interval: (index: any) => {
            return (
              index === startIndex ||
              index === midIndex1 ||
              index === midIndex2 ||
              index === endIndex
            );
          },
          color: "#535862",
          fontSize: 12,
          align: "center",
          fontFamily: "Inter",
          alignMinLabel: "left",
          alignMaxLabel: "right",
        },
        nameTextStyle: {
          color: "#535862",
          fontSize: 12,
          fontFamily: "Inter",
        },
      },
      yAxis: {
        type: "value",
        name: "Value",
        nameLocation: "center",
        nameTextStyle: {
          color: "#535862",
          fontSize: "12px",
          fontFamily: "Inter",
          padding: [0, 0, 40, 0],
        },
        splitLine: { show: true, lineStyle: { color: "#F5F5F5", width: 1 } },
        axisLine: { show: false, lineStyle: { color: "#F5F5F5", width: 2 } },
        axisLabel: {
          color: "#535862",
          fontSize: "12px",
          fontFamily: "Inter",
          width: 50, 
          overflow: "truncate",
          ellipsis: "...",
          align: "right",
        },
      },
      series,
      animationDuration: 1000,
      // animationEasing: 'elasticOut',
      animationDurationUpdate: 0,
      animationEasingUpdate: "bounceOut",
    };

    const handleResize = debounce(() => {
      chartInstance.resize();
    }, 200);

    const resizeObserver = new ResizeObserver(handleResize);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    window.addEventListener("resize", handleResize);

    chartInstance.setOption(option);

    return () => {
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      chartInstance.dispose();
    };
  }, [data, lines, xAxisKey, showLegend, showTooltip]);

  return (
    <div
      ref={containerRef}
      style={{ position: "relative", width: "100%", height: "100%" }}
    >
      <div
        ref={chartRef}
        style={{
          width: "100%",
          height: "100%",
          background: "#ffffff",
          padding: "0px",
          borderRadius: "16px",
          boxShadow: "0 1px 8px rgba(0, 0, 0, 0.07",
          border: "1px solid #fff",
          transition: "all 0.3s ease-in-out",
          minWidth: 0,
        }}
      />
    </div>
  );
};
EChartsLineChart.displayName = "EChartsLineChart";

export default React.memo(EChartsLineChart);
