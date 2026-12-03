import { memo, useMemo, useState } from 'react';
import { Typography, Segmented, Empty } from 'antd';
import { fmtMoney } from '../../utils/formatters';
import ApexChart from './ApexChart';

const { Text } = Typography;

const PALETTE = [
  '#1E4DB7',
  '#1A9BFC',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#64748B',
];

function fmtCompactCenterMoney(val) {
  const n = Number(val) || 0;
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}tr`;
  }
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return `${n}đ`;
}

/**
 * Thẻ Phân bổ Khóa học dùng ApexCharts Donut Chart tương tác + xếp hạng chi tiết
 */
const CourseBreakdownCard = memo(function CourseBreakdownCard({
  courseStats,
  isMobile,
}) {
  const [by, setBy] = useState('students');

  const ranked = useMemo(() => {
    const sorted = [...courseStats].sort((a, b) =>
      by === 'students'
        ? b.students - a.students || b.collected - a.collected
        : b.collected - a.collected || b.students - a.students,
    );
    const total = sorted.reduce(
      (sum, c) => sum + (by === 'students' ? c.students : c.collected),
      0,
    );
    return {
      total,
      items: sorted.map((c, idx) => {
        const val = by === 'students' ? c.students : c.collected;
        return {
          ...c,
          color: PALETTE[idx % PALETTE.length],
          metricValue: val,
          percent: total > 0 ? Math.round((val / total) * 100) : 0,
        };
      }),
    };
  }, [courseStats, by]);

  const series = useMemo(
    () => ranked.items.map((item) => item.metricValue),
    [ranked.items],
  );

  const options = useMemo(
    () => ({
      labels: ranked.items.map((item) => item.title),
      colors: ranked.items.map((item) => item.color),
      stroke: {
        width: 2.5,
        colors: ['#FFFFFF'],
      },
      dataLabels: { enabled: false },
      legend: { show: false },
      plotOptions: {
        pie: {
          expandOnClick: true,
          donut: {
            size: '71%',
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: '11.5px',
                fontWeight: 500,
                color: '#64748B',
                offsetY: 18,
              },
              value: {
                show: true,
                fontSize: '20px',
                fontWeight: 800,
                color: '#0F172A',
                offsetY: -14,
                formatter: (val) =>
                  by === 'students'
                    ? `${Math.round(Number(val) || 0)} HV`
                    : fmtCompactCenterMoney(val),
              },
              total: {
                show: true,
                showAlways: false,
                label: by === 'students' ? 'Tổng học viên' : 'Tổng thực thu',
                fontSize: '11.5px',
                fontWeight: 500,
                color: '#64748B',
                formatter: () =>
                  by === 'students'
                    ? `${ranked.total} HV`
                    : fmtCompactCenterMoney(ranked.total),
              },
            },
          },
        },
      },
      tooltip: {
        y: {
          formatter: (val) =>
            by === 'students' ? `${val} học viên` : fmtMoney(val),
        },
      },
    }),
    [ranked.items, ranked.total, by],
  );

  const hasChartData = ranked.total > 0;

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
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 8,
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
            Phân bổ khóa học
          </Text>
          <Text style={{ fontSize: 12, color: '#64748B' }}>
            Tỉ trọng & hiệu suất lấp đầy từng khóa
          </Text>
        </div>

        <Segmented
          size="small"
          value={by}
          onChange={setBy}
          options={[
            { label: 'Học viên', value: 'students' },
            { label: 'Thực thu', value: 'revenue' },
          ]}
          style={{ background: '#F1F5F9', padding: 2 }}
        />
      </div>

      {ranked.items.length === 0 ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 240,
          }}
        >
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <Text style={{ color: '#94A3B8', fontSize: 13 }}>
                Chưa có dữ liệu khóa học
              </Text>
            }
          />
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          {hasChartData && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <ApexChart
                key={by}
                type="donut"
                series={series}
                options={options}
                height={176}
                width={210}
              />
            </div>
          )}

          {/* Bảng xếp hạng gọn các khóa học */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {ranked.items.slice(0, 5).map((seg) => (
              <div
                key={seg.id}
                className="dashboard-list-row"
                style={{
                  padding: '7px 10px',
                  borderRadius: 10,
                  border: '1px solid transparent',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: '50%',
                        background: seg.color,
                        flexShrink: 0,
                      }}
                    />
                    <Text
                      strong
                      style={{
                        fontSize: 13,
                        color: '#0F172A',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={seg.title}
                    >
                      {seg.title}
                    </Text>
                  </div>

                  <div
                    style={{
                      textAlign: 'right',
                      flexShrink: 0,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A' }}>
                      {by === 'students' ? `${seg.students} HV` : fmtMoney(seg.collected)}
                    </span>
                    <span style={{ fontSize: 11.5, color: '#94A3B8', marginLeft: 5 }}>
                      ({seg.percent}%)
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 3,
                    paddingLeft: 17,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 11.5,
                    color: '#64748B',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <span>
                    {seg.sessions} lớp · Lấp đầy {seg.fillRate}%
                  </span>
                  <span style={{ color: '#1E4DB7', fontWeight: 600 }}>
                    {by === 'students' ? fmtMoney(seg.collected) : `${seg.students} HV`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

export default CourseBreakdownCard;
