import { memo } from 'react';
import { Card, Flex, Grid } from 'antd';
import { ArrowRightOutlined, ClockCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { T, CUSTOMER_STATUS_CFG } from '../../constants';
import { getSessionFlatLessons } from '../../utils/formatters';

/**
 * Thẻ hiển thị thông tin lớp học cho khách hàng — Thiết kế ĐỒNG BỘ 100% cho mọi loại lớp
 * (Dù lớp 1 khung giờ hay nhiều khung giờ đều dùng chung 1 layout thống nhất):
 *  - Header: Chỉ gồm Mã lớp (Trái, hiển thị trọn vẹn không bị cắt) & Pill chỗ trống (Phải)
 *  - Body: Lưới 2 cột (2 buổi / 1 dòng) cân đối, mỗi ô Buổi đều có Ngày (DD/MM) + Khung giờ
 *  - Footer: Sĩ số (Trái) & Đăng ký -> (Phải)
 */
const CustomerSessionCard = memo(function CustomerSessionCard({ session, onRegister }) {
  const screens = Grid.useBreakpoint();
  const isFull = session.status !== 'open';
  const cfg = CUSTOMER_STATUS_CFG[session.status] ?? CUSTOMER_STATUS_CFG.closed;
  const lessons = getSessionFlatLessons(session);
  const remainingSeats = Math.max(0, (session.maxCapacity ?? 0) - (session.currentBooked ?? 0));

  return (
    <Card
      className={`session-card ${!isFull ? 'session-card-interactive' : 'session-card-disabled'}`}
      hoverable={!isFull}
      onClick={() => !isFull && onRegister?.(session)}
      styles={{
        body: {
          padding: screens.md ? '18px 20px' : '16px',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        },
      }}
      style={{
        height: '100%',
        borderRadius: 18,
        background: T.white,
        border: `1px solid ${T.gray2}`,
        boxShadow: '0 2px 12px rgba(0, 0, 0, 0.03)',
        overflow: 'hidden',
        cursor: !isFull ? 'pointer' : 'default',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        opacity: isFull ? 0.78 : 1,
      }}
    >
      {/* ── Hàng 1: Mã lớp (Trái) & Badge trạng thái (Phải) — Rộng rãi, không bao giờ bị cắt chữ ── */}
      <Flex
        justify="space-between"
        align="center"
        gap={10}
        style={{ marginBottom: 14, flexWrap: 'nowrap' }}
      >
        <span
          className="session-tag-code"
          style={{
            backgroundColor: isFull ? '#8E8E93' : T.black,
            color: T.white,
            fontWeight: 700,
            fontSize: 12.5,
            letterSpacing: 0.3,
            padding: '4px 11px',
            borderRadius: 8,
            display: 'inline-block',
            lineHeight: '18px',
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={session.classCode}
        >
          {session.classCode}
        </span>

        {/* Pill trạng thái */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            backgroundColor: !isFull ? '#ECFDF3' : '#F4F4F6',
            color: !isFull ? '#15803D' : T.gray3,
            padding: '4px 11px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: !isFull ? '#22C55E' : cfg.dot,
              display: 'inline-block',
              flexShrink: 0,
              animation: !isFull ? 'statusPulse 2s infinite ease-in-out' : 'none',
            }}
          />
          {!isFull && remainingSeats > 0 ? `Còn ${remainingSeats} chỗ` : cfg.label}
        </span>
      </Flex>

      {/* ── Hàng 2: Lịch các buổi học đồng bộ 100% (Lưới 2 cột: mỗi ô gồm Buổi X + Ngày DD/MM + Khung giờ) ── */}
      <div
        className="session-dates-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 10,
          marginBottom: 16,
          flex: 1,
          alignContent: 'start',
        }}
      >
        {lessons.map((lesson, i) => (
          <div
            key={i}
            className="session-date-box"
            style={{
              background: '#FAFAFC',
              border: '1px solid #ECECEE',
              borderRadius: 12,
              padding: '9px 11px',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
              transition: 'all 0.2s ease',
            }}
          >
            <Flex justify="space-between" align="center" gap={6}>
              <span
                style={{
                  fontSize: 11.5,
                  color: T.gray3,
                  fontWeight: 600,
                  lineHeight: 1.2,
                }}
              >
                Buổi {lesson.lessonNumber}
              </span>
              <span
                style={{
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: T.black,
                  lineHeight: 1.2,
                  letterSpacing: -0.2,
                }}
              >
                {dayjs(lesson.date).format('DD/MM')}
              </span>
            </Flex>

            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: '#3A3A3C',
                background: '#FFFFFF',
                border: '1px solid #E5E5EA',
                borderRadius: 7,
                padding: '3px 8px',
                textAlign: 'center',
                lineHeight: 1.35,
                letterSpacing: -0.2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              <ClockCircleOutlined style={{ fontSize: 11, color: '#8E8E93', flexShrink: 0 }} />
              <span>{lesson.timeSlot || session.timeSlot}</span>
            </div>
          </div>
        ))}
      </div>

      {/* ── Hàng 3: Footer Sĩ số (Trái) & CTA Đăng ký (Phải) ── */}
      <Flex
        justify="space-between"
        align="center"
        style={{
          marginTop: 'auto',
          paddingTop: 12,
          borderTop: '1px solid #F2F2F7',
          fontSize: 13,
          lineHeight: 1.4,
        }}
      >
        <span style={{ color: T.gray3 }}>
          Sĩ số:{' '}
          <strong style={{ color: T.black, fontWeight: 600 }}>
            {session.currentBooked}/{session.maxCapacity} học viên
          </strong>
        </span>

        {!isFull ? (
          <span
            className="session-card-cta"
            style={{
              color: '#A85D6E',
              fontWeight: 600,
              fontSize: 13,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              transition: 'transform 0.2s ease, color 0.2s ease',
            }}
          >
            Đăng ký
            <ArrowRightOutlined className="session-card-cta-arrow" style={{ fontSize: 11, transition: 'transform 0.2s ease' }} />
          </span>
        ) : (
          <span style={{ color: T.gray3, fontSize: 12.5, fontWeight: 500 }}>
            {cfg.label}
          </span>
        )}
      </Flex>
    </Card>
  );
});

export default CustomerSessionCard;
