import { memo, useState } from 'react';
import { Row, Col, Typography, Button, Segmented, Empty } from 'antd';
import {
  ArrowRightOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { fmtMoney } from '../../utils/formatters';
import { ClassCodeTag, SessionStatusTag } from '../common/StatusTags';

const { Text } = Typography;

/**
 * Định dạng mốc ngày sắp tới dễ đọc tức thì (Hôm nay, Ngày mai, Còn X ngày, DD/MM)
 */
function formatRelativeDay(dateObj) {
  if (!dateObj) return null;
  const target = dayjs(dateObj).startOf('day');
  const today = dayjs().startOf('day');
  const diff = target.diff(today, 'day');

  if (diff === 0) return { label: 'Hôm nay', tone: '#DC2626', bg: '#FEF2F2' };
  if (diff === 1) return { label: 'Ngày mai', tone: '#D97706', bg: '#FFFBEB' };
  if (diff > 1 && diff <= 7) {
    return { label: `Còn ${diff} ngày`, tone: '#1E4DB7', bg: '#EBF3FE' };
  }
  return {
    label: target.format('DD/MM/YYYY'),
    tone: '#475569',
    bg: '#F1F5F9',
  };
}

/**
 * Hàng 3 của Dashboard:
 *  - Trái: Lớp học sắp khai giảng / đang mở nhận học viên
 *  - Phải: Học viên cần thu học phí / Đăng ký gần đây
 */
const DashboardActionPanels = memo(function DashboardActionPanels({
  upcomingSessions,
  unpaidStudents,
  recentStudents,
  isMobile,
  onNavigate,
}) {
  const [studentTab, setStudentTab] = useState('unpaid');
  const studentList = studentTab === 'unpaid' ? unpaidStudents : recentStudents;

  return (
    <Row gutter={[16, 16]}>
      {/* ── Bảng trái: Lịch học sắp diễn ra ── */}
      <Col xs={24} lg={12}>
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
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div>
              <Text strong style={{ fontSize: 15, color: '#0F172A', display: 'block' }}>
                Lớp học sắp diễn ra
              </Text>
              <Text style={{ fontSize: 12, color: '#64748B' }}>
                Các lớp có buổi học gần nhất và tình trạng chỗ trống
              </Text>
            </div>
            <Button
              type="link"
              size="small"
              onClick={() => onNavigate?.('/admin/sessions')}
              style={{
                padding: '0 4px',
                fontWeight: 600,
                fontSize: 12.5,
                color: '#1E4DB7',
              }}
            >
              Tất cả <ArrowRightOutlined style={{ fontSize: 11 }} />
            </Button>
          </div>

          {upcomingSessions.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200 }}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <Text style={{ color: '#94A3B8', fontSize: 13 }}>
                    Chưa có lớp học nào sắp khai giảng
                  </Text>
                }
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {upcomingSessions.map((item) => {
                const rel = formatRelativeDay(item.nextDate);
                const pct =
                  item.maxCapacity > 0
                    ? Math.round((item.currentBooked / item.maxCapacity) * 100)
                    : 0;
                const remaining = Math.max(0, (item.maxCapacity || 0) - (item.currentBooked || 0));

                return (
                  <div
                    key={item._id}
                    className="dashboard-list-row"
                    onClick={() => onNavigate?.('/admin/sessions')}
                    style={{
                      padding: '11px 13px',
                      borderRadius: 11,
                      border: '1px solid #EEF2F6',
                      background: '#FAFBFD',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                        <ClassCodeTag code={item.classCode} />
                        <Text
                          strong
                          style={{
                            fontSize: 13.5,
                            color: '#0F172A',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={item.campaignTitle}
                        >
                          {item.campaignTitle}
                        </Text>
                      </div>

                      {rel && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: rel.tone,
                            background: rel.bg,
                            padding: '2px 8px',
                            borderRadius: 999,
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          {rel.label}
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                        fontSize: 12,
                        color: '#64748B',
                      }}
                    >
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                        {item.nextDate && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <CalendarOutlined style={{ fontSize: 11.5, color: '#94A3B8' }} />
                            {dayjs(item.nextDate).format('DD/MM/YYYY')}
                          </span>
                        )}
                        {item.nextTimeSlot && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <ClockCircleOutlined style={{ fontSize: 11.5, color: '#94A3B8' }} />
                            {item.nextTimeSlot}
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <div
                            style={{
                              width: 44,
                              height: 5,
                              borderRadius: 999,
                              background: '#E2E8F0',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${Math.min(100, pct)}%`,
                                height: '100%',
                                borderRadius: 999,
                                background: remaining === 0 ? '#10B981' : '#1E4DB7',
                              }}
                            />
                          </div>
                          <span
                            style={{
                              fontSize: 11.5,
                              fontWeight: 600,
                              color: '#334155',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {item.currentBooked}/{item.maxCapacity}
                          </span>
                        </div>
                        <SessionStatusTag status={item.status} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Col>

      {/* ── Bảng phải: Cần thu học phí / Đăng ký gần đây ── */}
      <Col xs={24} lg={12}>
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
              alignItems: isMobile ? 'flex-start' : 'center',
              justifyContent: 'space-between',
              flexDirection: isMobile ? 'column' : 'row',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div>
              <Text strong style={{ fontSize: 15, color: '#0F172A', display: 'block' }}>
                {studentTab === 'unpaid' ? 'Học viên còn nợ học phí' : 'Đăng ký gần đây'}
              </Text>
              <Text style={{ fontSize: 12, color: '#64748B' }}>
                {studentTab === 'unpaid'
                  ? 'Danh sách ưu tiên theo dõi và nhắc hoàn tất học phí'
                  : 'Các học viên mới ghi danh gần nhất'}
              </Text>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Segmented
                size="small"
                value={studentTab}
                onChange={setStudentTab}
                options={[
                  { label: `Còn nợ (${unpaidStudents.length})`, value: 'unpaid' },
                  { label: 'Mới nhất', value: 'recent' },
                ]}
                style={{ background: '#F1F5F9', padding: 2 }}
              />
            </div>
          </div>

          {studentList.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 200, gap: 6 }}>
              {studentTab === 'unpaid' ? (
                <>
                  <CheckCircleOutlined style={{ fontSize: 30, color: '#10B981' }} />
                  <Text strong style={{ color: '#0F172A', fontSize: 14 }}>
                    Không có học viên còn nợ
                  </Text>
                  <Text style={{ color: '#64748B', fontSize: 12.5 }}>
                    Tất cả học viên trong phạm vi lọc đã hoàn tất học phí.
                  </Text>
                </>
              ) : (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={<Text style={{ color: '#94A3B8', fontSize: 13 }}>Chưa có học viên nào</Text>}
                />
              )}
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {studentList.slice(0, 5).map((st) => (
                  <div
                    key={`${st.sessionId}-${st._id}`}
                    className="dashboard-list-row"
                    onClick={() => onNavigate?.('/admin/students')}
                    style={{
                      padding: '10px 13px',
                      borderRadius: 11,
                      border: '1px solid #EEF2F6',
                      background: '#FAFBFD',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                        <Text
                          strong
                          style={{
                            fontSize: 13.5,
                            color: '#0F172A',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {st.name}
                        </Text>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: '#1E4DB7',
                            background: '#EBF3FE',
                            padding: '1px 7px',
                            borderRadius: 6,
                            flexShrink: 0,
                          }}
                        >
                          {st.classCode}
                        </span>
                      </div>

                      <div
                        style={{
                          marginTop: 3,
                          fontSize: 12,
                          color: '#64748B',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        <span style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                          {st.phone}
                        </span>
                        <span>·</span>
                        <span
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {st.campaignTitle}
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        textAlign: 'right',
                        flexShrink: 0,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {!st.isFullyPaid && st.remainingAmount > 0 ? (
                        <>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#D97706' }}>
                            Nợ {fmtMoney(st.remainingAmount)}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 1 }}>
                            Đã cọc {fmtMoney(st.depositAmount)}
                          </div>
                        </>
                      ) : (
                        <>
                          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#15803D' }}>
                            Đã đóng đủ
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 1 }}>
                            {fmtMoney(st.depositAmount)}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ textAlign: 'right', paddingTop: 2 }}>
                <Button
                  type="link"
                  size="small"
                  onClick={() => onNavigate?.('/admin/students')}
                  style={{
                    padding: '0 4px',
                    fontWeight: 600,
                    fontSize: 12.5,
                    color: '#1E4DB7',
                  }}
                >
                  Quản lý toàn bộ học viên <ArrowRightOutlined style={{ fontSize: 11 }} />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Col>
    </Row>
  );
});

export default DashboardActionPanels;
