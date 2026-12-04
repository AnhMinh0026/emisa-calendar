import { memo } from "react";
import { Card, Flex, Grid } from "antd";
import { ArrowRightOutlined, ClockCircleOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { CUSTOMER_STATUS_CFG } from "../../constants";
import { getSessionFlatLessons } from "../../utils/formatters";

/**
 * Thẻ hiển thị thông tin lớp học cho khách hàng:
 * - Phân cấp màu sắc trực quan, dễ quét nhanh (Xanh lá = Còn chỗ, Xám dịu = Đã đầy/đóng,
 *   nền thẻ sáng sạch + chữ trung tính rõ nét + điểm nhấn thương hiệu #790B13)
 */
const CustomerSessionCard = memo(function CustomerSessionCard({
  session,
  onRegister,
}) {
  const screens = Grid.useBreakpoint();
  const isFull = session.status !== "open";
  const cfg = CUSTOMER_STATUS_CFG[session.status] ?? CUSTOMER_STATUS_CFG.closed;
  const lessons = getSessionFlatLessons(session);
  const remainingSeats = Math.max(
    0,
    (session.maxCapacity ?? 0) - (session.currentBooked ?? 0),
  );

  return (
    <Card
      className={`user-session-card ${!isFull ? "is-interactive" : "is-full"}`}
      hoverable={!isFull}
      onClick={() => !isFull && onRegister?.(session)}
      styles={{
        body: {
          padding: screens.md ? "18px 20px" : "16px",
          display: "flex",
          flexDirection: "column",
          height: "100%",
        },
      }}
      style={{
        height: "100%",
        overflow: "hidden",
        cursor: !isFull ? "pointer" : "default",
      }}
    >
      {/* Hàng 1: Mã lớp (Trái) & Badge trạng thái trực quan (Phải) */}
      <Flex
        justify="space-between"
        align="center"
        gap={10}
        style={{ marginBottom: 14, flexWrap: "nowrap" }}
      >
        <span
          style={{
            backgroundColor: isFull ? "#9CA3AF" : "#1D1D1F",
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: 12.5,
            letterSpacing: "0.03em",
            padding: "4px 11px",
            borderRadius: 8,
            display: "inline-block",
            lineHeight: "18px",
            maxWidth: "100%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={session.classCode}
        >
          {session.classCode}
        </span>

        {/* Pill trạng thái: Xanh lá tươi khi còn chỗ, Xám trung tính khi đã đầy/đóng */}
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            backgroundColor: !isFull ? "#ECFDF3" : "#E4E0DD",
            color: !isFull ? "#15803D" : "#78716C",
            padding: "4px 11px",
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <span
            className={!isFull ? "user-session-status-dot" : undefined}
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: !isFull ? "#22C55E" : "#A8A29E",
              display: "inline-block",
              flexShrink: 0,
            }}
          />
          {!isFull && remainingSeats > 0
            ? `Còn ${remainingSeats} chỗ`
            : cfg.label}
        </span>
      </Flex>

      {/* Hàng 2: Lưới các buổi học (2 buổi / dòng) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 10,
          marginBottom: 16,
          flex: 1,
          alignContent: "start",
        }}
      >
        {lessons.map((lesson, i) => (
          <div
            key={i}
            className="user-session-date-box"
            style={{
              background: isFull ? "#E6E0DC" : "#FAFAFC",
              border: isFull ? "1px solid #DBD4CF" : "1px solid #ECECEE",
              borderRadius: 12,
              padding: "9px 11px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
              transition: "all 0.2s ease",
            }}
          >
            <Flex justify="space-between" align="center" gap={6}>
              <span
                style={{
                  fontSize: 11.5,
                  color: "#8E8E93",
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
                  color: isFull ? "#57534E" : "#1D1D1F",
                  lineHeight: 1.2,
                  letterSpacing: "-0.02em",
                }}
              >
                {dayjs(lesson.date).format("DD/MM")}
              </span>
            </Flex>

            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: isFull ? "#78716C" : "#3A3A3C",
                background: isFull ? "#F5F2F0" : "#FFFFFF",
                border: isFull ? "1px solid #DDD6D1" : "1px solid #E5E5EA",
                borderRadius: 7,
                padding: "3px 8px",
                textAlign: "center",
                lineHeight: 1.35,
                letterSpacing: "-0.015em",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 5,
              }}
            >
              <ClockCircleOutlined
                style={{
                  fontSize: 11,
                  color: isFull ? "#A8A29E" : "#8E8E93",
                  flexShrink: 0,
                }}
              />
              <span>{lesson.timeSlot || session.timeSlot}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Hàng 3: Footer Sĩ số & CTA Đăng ký */}
      <Flex
        justify="space-between"
        align="center"
        style={{
          marginTop: "auto",
          paddingTop: 12,
          borderTop: isFull ? "1px solid #DDD6D1" : "1px solid #F2F2F7",
          fontSize: 13,
          lineHeight: 1.4,
        }}
      >
        <span style={{ color: "#8E8E93" }}>
          Sĩ số:{" "}
          <strong
            style={{
              color: isFull ? "#57534E" : "#1D1D1F",
              fontWeight: 600,
            }}
          >
            {session.currentBooked}/{session.maxCapacity} học viên
          </strong>
        </span>

        {!isFull ? (
          <span
            style={{
              color: "var(--red-main)",
              fontWeight: 700,
              fontSize: 13,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            Đăng ký
            <ArrowRightOutlined
              className="user-session-cta-arrow"
              style={{ fontSize: 11, transition: "transform 0.24s ease" }}
            />
          </span>
        ) : (
          <span
            style={{
              color: "#78716C",
              fontSize: 12.5,
              fontWeight: 500,
            }}
          >
            {cfg.label}
          </span>
        )}
      </Flex>
    </Card>
  );
});

export default CustomerSessionCard;
