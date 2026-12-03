import { memo, useMemo } from 'react';
import { Row, Col, Typography } from 'antd';
import {
  WalletOutlined,
  ExclamationCircleOutlined,
  TeamOutlined,
  FundOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { fmtMoney } from '../../utils/formatters';
import ApexChart from './ApexChart';

const { Text } = Typography;

/**
 * Mini Area Sparkline bằng ApexCharts hiển thị xu hướng mượt ngay trong thẻ KPI
 */
const KpiSparkline = memo(function KpiSparkline({ data, color, categories, valueFormatter }) {
  const series = useMemo(() => [{ name: 'Xu hướng', data }], [data]);

  const options = useMemo(
    () => ({
      chart: {
        sparkline: { enabled: true },
        animations: { enabled: true, speed: 500 },
      },
      stroke: {
        curve: 'smooth',
        width: 2.2,
      },
      colors: [color],
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.28,
          opacityTo: 0.02,
          stops: [0, 95, 100],
        },
      },
      tooltip: {
        fixed: { enabled: false },
        x: {
          show: true,
          formatter: (_, opts) => {
            const label = categories?.[opts?.dataPointIndex];
            return label ? `Tháng ${label}` : '';
          },
        },
        y: {
          title: { formatter: () => '' },
          formatter: (val) => (valueFormatter ? valueFormatter(val) : String(val)),
        },
        marker: { show: false },
      },
    }),
    [color, categories, valueFormatter],
  );

  if (!data || data.length < 2) return null;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{ marginTop: 10, marginLeft: -4, marginRight: -4 }}
    >
      <ApexChart type="area" series={series} options={options} height={38} />
    </div>
  );
});

const KpiCard = memo(function KpiCard({
  title,
  value,
  subText,
  accentColor,
  iconBg,
  icon,
  progressPercent,
  progressColor,
  sparklineData,
  sparklineCategories,
  sparklineFormatter,
  onClick,
  actionHint,
}) {
  const hasSparkline = Array.isArray(sparklineData) && sparklineData.length >= 2;

  return (
    <div
      className={`dashboard-kpi-card${onClick ? ' dashboard-kpi-card--clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      style={{
        height: '100%',
        background: '#FFFFFF',
        border: '1px solid #E8EEF5',
        borderRadius: 14,
        padding: '18px 20px 16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: onClick ? 'pointer' : 'default',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.02)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <Text
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: '#64748B',
              display: 'block',
              lineHeight: 1.3,
            }}
          >
            {title}
          </Text>
          <div
            style={{
              marginTop: 8,
              fontSize: 23.5,
              fontWeight: 800,
              color: accentColor || '#0F172A',
              letterSpacing: -0.6,
              lineHeight: 1.15,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={String(value)}
          >
            {value}
          </div>
        </div>

        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 11,
            background: iconBg,
            color: accentColor || '#1E4DB7',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 18,
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
      </div>

      {/* Sparkline xu hướng (nếu có >= 2 tháng) hoặc thanh tiến độ tinh gọn */}
      {hasSparkline ? (
        <KpiSparkline
          data={sparklineData}
          color={accentColor || '#1E4DB7'}
          categories={sparklineCategories}
          valueFormatter={sparklineFormatter}
        />
      ) : (
        typeof progressPercent === 'number' && (
          <div
            style={{
              height: 5,
              borderRadius: 999,
              background: '#F1F5F9',
              overflow: 'hidden',
              marginTop: 14,
            }}
          >
            <div
              style={{
                width: `${Math.min(100, Math.max(0, progressPercent))}%`,
                height: '100%',
                borderRadius: 999,
                background: progressColor || accentColor || '#1E4DB7',
                transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
        )
      )}

      <div
        style={{
          marginTop: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          fontSize: 12,
          color: '#64748B',
          lineHeight: 1.35,
        }}
      >
        <span
          style={{
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {subText}
        </span>
        {actionHint && (
          <span
            className="dashboard-kpi-arrow"
            style={{
              color: '#94A3B8',
              fontSize: 11,
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            {actionHint} <ArrowRightOutlined style={{ fontSize: 10 }} />
          </span>
        )}
      </div>
    </div>
  );
});

const DashboardKpiRow = memo(function DashboardKpiRow({
  summary,
  monthlyTrend = [],
  onNavigate,
}) {
  const {
    totalCollected,
    totalRemaining,
    totalExpected,
    collectionRate,
    totalStudents,
    fullyPaidCount,
    unpaidCount,
    fillRate,
    totalBooked,
    totalCapacity,
    openSessionsCount,
    fullSessionsCount,
  } = summary;

  const recentTrend = useMemo(() => monthlyTrend.slice(-6), [monthlyTrend]);
  const categories = useMemo(() => recentTrend.map((d) => d.month), [recentTrend]);
  const collectedSeries = useMemo(() => recentTrend.map((d) => d.collected), [recentTrend]);
  const remainingSeries = useMemo(() => recentTrend.map((d) => d.remaining), [recentTrend]);
  const studentSeries = useMemo(() => recentTrend.map((d) => d.students), [recentTrend]);
  const fillSeries = useMemo(() => recentTrend.map((d) => d.fillRate ?? 0), [recentTrend]);

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} sm={12} xl={6}>
        <KpiCard
          title="Thực thu học phí"
          value={fmtMoney(totalCollected)}
          subText={
            totalExpected > 0
              ? `Đạt ${collectionRate}% trên tổng ${fmtMoney(totalExpected)}`
              : 'Chưa có phát sinh học phí'
          }
          accentColor="#1E4DB7"
          iconBg="#EBF3FE"
          icon={<WalletOutlined />}
          progressPercent={collectionRate}
          progressColor="linear-gradient(90deg, #1E4DB7 0%, #1A9BFC 100%)"
          sparklineData={collectedSeries}
          sparklineCategories={categories}
          sparklineFormatter={fmtMoney}
        />
      </Col>

      <Col xs={24} sm={12} xl={6}>
        <KpiCard
          title="Học phí còn phải thu"
          value={fmtMoney(totalRemaining)}
          subText={
            unpaidCount > 0
              ? `${unpaidCount} học viên chưa đóng đủ`
              : 'Tất cả học viên đã hoàn tất'
          }
          accentColor={totalRemaining > 0 ? '#D97706' : '#15803D'}
          iconBg={totalRemaining > 0 ? '#FEF3C7' : '#ECFDF3'}
          icon={<ExclamationCircleOutlined />}
          progressPercent={totalExpected > 0 ? 100 - collectionRate : 0}
          progressColor={totalRemaining > 0 ? '#F59E0B' : '#22C55E'}
          sparklineData={remainingSeries}
          sparklineCategories={categories}
          sparklineFormatter={fmtMoney}
          onClick={() => onNavigate?.('/admin/students')}
          actionHint="Xem"
        />
      </Col>

      <Col xs={24} sm={12} xl={6}>
        <KpiCard
          title="Tổng học viên đăng ký"
          value={`${totalStudents} HV`}
          subText={`${fullyPaidCount} đóng đủ · ${unpaidCount} còn nợ`}
          accentColor="#10B981"
          iconBg="#ECFDF5"
          icon={<TeamOutlined />}
          progressPercent={
            totalStudents > 0
              ? Math.round((fullyPaidCount / totalStudents) * 100)
              : 0
          }
          progressColor="#10B981"
          sparklineData={studentSeries}
          sparklineCategories={categories}
          sparklineFormatter={(v) => `${v} học viên`}
          onClick={() => onNavigate?.('/admin/students')}
          actionHint="Chi tiết"
        />
      </Col>

      <Col xs={24} sm={12} xl={6}>
        <KpiCard
          title="Tỉ lệ lấp đầy lớp"
          value={`${fillRate}%`}
          subText={`${totalBooked}/${totalCapacity} chỗ · ${openSessionsCount} mở · ${fullSessionsCount} đầy`}
          accentColor="#0284C7"
          iconBg="#E0F2FE"
          icon={<FundOutlined />}
          progressPercent={fillRate}
          progressColor="linear-gradient(90deg, #0284C7 0%, #38BDF8 100%)"
          sparklineData={fillSeries}
          sparklineCategories={categories}
          sparklineFormatter={(v) => `${v}%`}
          onClick={() => onNavigate?.('/admin/sessions')}
          actionHint="Lịch lớp"
        />
      </Col>
    </Row>
  );
});

export default DashboardKpiRow;
