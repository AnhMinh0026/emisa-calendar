import { memo, useEffect, useRef } from 'react';
import ApexCharts from 'apexcharts';

/**
 * Wrapper nhẹ cho ApexCharts tương thích hoàn toàn React 19 + StrictMode.
 * Quản lý vòng đời render / update / destroy an toàn, không dùng thư viện bridge cũ.
 */
const ApexChart = memo(function ApexChart({
  type = 'line',
  series = [],
  options = {},
  height = 280,
  width = '100%',
  className,
  style,
}) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const prevTypeRef = useRef(type);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let disposed = false;

    const mergedConfig = {
      ...options,
      chart: {
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
        toolbar: { show: false },
        zoom: { enabled: false },
        animations: {
          enabled: true,
          speed: 550,
          animateGradually: { enabled: true, delay: 70 },
          dynamicAnimation: { enabled: true, speed: 350 },
        },
        ...(options.chart || {}),
        type,
        height,
        width,
      },
      series,
    };

    const mountChart = () => {
      if (chartRef.current) {
        try {
          chartRef.current.destroy();
        } catch {
          // Bỏ qua nếu instance đã bị huỷ
        }
        chartRef.current = null;
      }

      const instance = new ApexCharts(el, mergedConfig);
      chartRef.current = instance;
      prevTypeRef.current = type;

      instance.render().catch(() => {
        // Bỏ qua nếu component bị unmount giữa chừng khi đang render
      });
    };

    // Nếu đổi loại biểu đồ hoặc chưa mount thì khởi tạo mới để tránh lỗi trục/SVG
    if (!chartRef.current || prevTypeRef.current !== type) {
      mountChart();
    } else {
      chartRef.current
        .updateOptions(mergedConfig, true, true)
        .catch(() => {
          if (!disposed) mountChart();
        });
    }

    return () => {
      disposed = true;
    };
  }, [type, series, options, height, width]);

  // Huỷ hoàn toàn instance khi unmount
  useEffect(() => {
    return () => {
      if (chartRef.current) {
        try {
          chartRef.current.destroy();
        } catch {
          // Bỏ qua
        }
        chartRef.current = null;
      }
    };
  }, []);

  return <div ref={containerRef} className={className} style={style} />;
});

export default ApexChart;
