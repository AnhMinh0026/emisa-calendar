import { memo, useMemo, useState } from 'react';
import { Typography, Segmented, Empty } from 'antd';
import { fmtMoney } from '../../utils/formatters';
import ApexChart from './ApexChart';

const { Text } = Typography;

/**
 * Định dạng tiền gọn cho trục Y (VD: 4.5tr, 800k, 0)
 */
function fmtShortMoney(val) {
  const num = Number(val) || 0;
  if (num === 0) return '0';
  if (num >= 1_000_000) {
    const m = num / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}tr`;
  }
  if (num >= 1_000) {
    return `${Math.round(num / 1_000)}k`;
  }
  return String(num);
}

/**
 * Biểu đồ chính theo Tháng dùng ApexCharts với 3 chế độ xem trực quan:
 *  - 'combo'   : Cột Thực thu + Đường cong Học viên (2 trục Y)
 *  - 'revenue' : Cột chồng Đã thu & Còn phải thu
 *  - 'trend'   : Biểu đồ vùng mềm (Smooth Area Spline) xu hướng Thực thu
 */
const MonthlyRevenueChart = memo(function MonthlyRevenueChart({
  monthlyData,
  isMobile,
}) {
  const [mode, setMode] = useState('combo');

  const displayData = useMemo(() => {
    if (!monthlyData || monthlyData.length === 0) return [];
    const limit = isMobile ? 6 : 10;
    return monthlyData.slice(-limit);
  }, [monthlyData, isMobile]);

  const categories = useMemo(
    () =>
      displayData.map((d) => {
        const [mm, yyyy] = d.month.split('/');
        return `T${mm}/${yyyy?.slice(-2) || ''}`;
      }),
    [displayData],
  );

  const { chartType, series, options } = useMemo(() => {
    const baseGrid = {
      borderColor: '#EEF2F6',
      strokeDashArray: 4,
      padding: { left: 4, right: 8, top: 4, bottom: 0 },
    };

    const baseXAxis = {
      categories,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        style: {
          colors: '#64748B',
          fontSize: '11.5px',
          fontWeight: 500,
        },
      },
    };

    const baseLegend = {
      position: 'top',
      horizontalAlign: 'left',
      fontSize: '12px',
      fontWeight: 500,
      labels: { colors: '#475569' },
      markers: { size: 7, shape: 'circle', offsetX: -3 },
      itemMargin: { horizontal: 12, vertical: 0 },
    };

    if (mode === 'combo') {
      return {
        chartType: 'line',
        series: [
          {
            name: 'Thực thu',
            type: 'column',
            data: displayData.map((d) => d.collected),
          },
          {
            name: 'Học viên',
            type: 'line',
            data: displayData.map((d) => d.students),
          },
        ],
        options: {
          colors: ['#1E4DB7', '#10B981'],
          stroke: {
            width: [0, 3],
            curve: 'smooth',
          },
          plotOptions: {
            bar: {
              borderRadius: 7,
              borderRadiusApplication: 'end',
              columnWidth: displayData.length <= 4 ? '32%' : '48%',
            },
          },
          fill: {
            type: ['gradient', 'solid'],
            gradient: {
              shade: 'light',
              type: 'vertical',
              shadeIntensity: 0.2,
              gradientToColors: ['#3B82F6'],
              opacityFrom: 1,
              opacityTo: 0.88,
              stops: [0, 100],
            },
          },
          markers: {
            size: [0, 5],
            colors: ['#FFFFFF'],
            strokeColors: '#10B981',
            strokeWidth: 2.5,
            hover: { size: 7 },
          },
          dataLabels: { enabled: false },
          grid: baseGrid,
          xaxis: baseXAxis,
          yaxis: [
            {
              labels: {
                formatter: fmtShortMoney,
                style: { colors: '#64748B', fontSize: '11.5px' },
              },
            },
            {
              opposite: true,
              min: 0,
              forceNiceScale: true,
              labels: {
                formatter: (val) => `${Math.round(val)} HV`,
                style: { colors: '#10B981', fontSize: '11.5px', fontWeight: 500 },
              },
            },
          ],
          legend: baseLegend,
          tooltip: {
            shared: true,
            intersect: false,
            x: {
              formatter: (_, { dataPointIndex }) => {
                const item = displayData[dataPointIndex];
                return item ? `Tháng ${item.month} (${item.sessions} lớp)` : '';
              },
            },
            y: [
              { formatter: (val) => fmtMoney(val) },
              { formatter: (val) => `${val} học viên` },
            ],
          },
        },
      };
    }

    if (mode === 'revenue') {
      return {
        chartType: 'bar',
        series: [
          {
            name: 'Đã thu',
            data: displayData.map((d) => d.collected),
          },
          {
            name: 'Còn phải thu',
            data: displayData.map((d) => d.remaining),
          },
        ],
        options: {
          chart: { stacked: true },
          colors: ['#1E4DB7', '#F59E0B'],
          plotOptions: {
            bar: {
              borderRadius: 6,
              borderRadiusApplication: 'end',
              borderRadiusWhenStacked: 'last',
              columnWidth: displayData.length <= 4 ? '32%' : '46%',
            },
          },
          dataLabels: { enabled: false },
          grid: baseGrid,
          xaxis: baseXAxis,
          yaxis: {
            labels: {
              formatter: fmtShortMoney,
              style: { colors: '#64748B', fontSize: '11.5px' },
            },
          },
          legend: baseLegend,
          tooltip: {
            shared: true,
            intersect: false,
            x: {
              formatter: (_, { dataPointIndex }) => {
                const item = displayData[dataPointIndex];
                if (!item) return '';
                const total = item.collected + item.remaining;
                return `Tháng ${item.month} · Tổng ${fmtMoney(total)}`;
              },
            },
            y: {
              formatter: (val) => fmtMoney(val),
            },
          },
        },
      };
    }

    // mode === 'trend'
    return {
      chartType: 'area',
      series: [
        {
          name: 'Thực thu',
          data: displayData.map((d) => d.collected),
        },
        {
          name: 'Tổng dự kiến',
          data: displayData.map((d) => d.collected + d.remaining),
        },
      ],
      options: {
        colors: ['#1E4DB7', '#94A3B8'],
        stroke: {
          curve: 'smooth',
          width: [3, 2],
          dashArray: [0, 5],
        },
        fill: {
          type: ['gradient', 'solid'],
          opacity: [1, 0],
          gradient: {
            shadeIntensity: 1,
            opacityFrom: 0.32,
            opacityTo: 0.02,
            stops: [0, 92, 100],
          },
        },
        markers: {
          size: [4, 0],
          colors: ['#FFFFFF'],
          strokeColors: '#1E4DB7',
          strokeWidth: 2.5,
          hover: { size: 6 },
        },
        dataLabels: { enabled: false },
        grid: baseGrid,
        xaxis: baseXAxis,
        yaxis: {
          labels: {
            formatter: fmtShortMoney,
            style: { colors: '#64748B', fontSize: '11.5px' },
          },
        },
        legend: baseLegend,
        tooltip: {
          shared: true,
          intersect: false,
          x: {
            formatter: (_, { dataPointIndex }) => {
              const item = displayData[dataPointIndex];
              return item ? `Tháng ${item.month} (${item.students} học viên)` : '';
            },
          },
          y: {
            formatter: (val) => fmtMoney(val),
          },
        },
      },
    };
  }, [mode, displayData, categories]);

  return (
    <div
      style={{
        height: '100%',
        background: '#FFFFFF',
        border: '1px solid #E8EEF5',
        borderRadius: 14,
        padding: isMobile ? '16px 14px' : '20px 22px',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header biểu đồ + chuyển 3 chế độ xem */}
      <div
        style={{
          display: 'flex',
          alignItems: isMobile ? 'flex-start' : 'center',
          justifyContent: 'space-between',
          flexDirection: isMobile ? 'column' : 'row',
          gap: 10,
          marginBottom: 10,
        }}
      >
        <div>
          <Text
            strong
            style={{
              fontSize: 15,
              color: '#0F172A',
              letterSpacing: -0.2,
              display: 'block',
            }}
          >
            {mode === 'combo'
              ? 'Thực thu & Học viên theo tháng'
              : mode === 'revenue'
                ? 'Cơ cấu học phí theo tháng'
                : 'Xu hướng tăng trưởng doanh thu'}
          </Text>
          <Text style={{ fontSize: 12, color: '#64748B' }}>
            {mode === 'combo'
              ? 'Kết hợp cột thực thu (VNĐ) và đường số lượng học viên từng tháng'
              : mode === 'revenue'
                ? 'So sánh phần đã thu và học phí còn phải thu theo từng tháng'
                : 'Đường thực thu so với tổng học phí dự kiến qua các tháng'}
          </Text>
        </div>

        <Segmented
          size="small"
          value={mode}
          onChange={setMode}
          options={[
            { label: 'Tổng hợp', value: 'combo' },
            { label: 'Doanh thu', value: 'revenue' },
            { label: 'Xu hướng', value: 'trend' },
          ]}
          style={{ background: '#F1F5F9', padding: 2 }}
        />
      </div>

      {displayData.length === 0 ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 260,
          }}
        >
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <Text style={{ color: '#94A3B8', fontSize: 13 }}>
                Chưa có dữ liệu theo tháng
              </Text>
            }
          />
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: isMobile ? 250 : 285 }}>
          <ApexChart
            key={mode}
            type={chartType}
            series={series}
            options={options}
            height={isMobile ? 255 : 290}
          />
        </div>
      )}
    </div>
  );
});

export default MonthlyRevenueChart;
