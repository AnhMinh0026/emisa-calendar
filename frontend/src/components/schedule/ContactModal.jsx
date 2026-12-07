import { memo, useState, useCallback } from "react";
import {
  Modal,
  Button,
  ConfigProvider,
  Flex,
  Typography,
  Grid,
  message,
} from "antd";
import {
  FacebookFilled,
  CopyOutlined,
  CheckOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import {
  getSessionScheduleGroups,
  getSessionFlatLessons,
} from "../../utils/formatters";

const { Text } = Typography;

/**
 * Biểu tượng Zalo nét mảnh đơn sắc đồng bộ bảng màu #111217 & #DFE5EB
 */
function ZaloMonoIcon({ size = 17 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ display: "block", flexShrink: 0 }}
    >
      <path
        d="M12 2.75C6.75 2.75 2.5 6.53 2.5 11.2C2.5 13.79 3.82 16.11 5.91 17.66C5.67 19.01 4.96 20.38 4.46 21.05C4.29 21.28 4.48 21.6 4.76 21.55C6.56 21.23 8.15 20.43 9.21 19.6C10.1 19.83 11.03 19.95 12 19.95C17.25 19.95 21.5 16.17 21.5 11.5C21.5 6.83 17.25 2.75 12 2.75Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 8.8H14.9L8.7 14.9H15.3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Modal hiển thị chi tiết ca học & hỗ trợ sao chép thông tin nhanh gửi qua Facebook / Zalo
 * Đồng bộ trực quan với CustomerSessionCard (phân cấp màu rõ ràng, dễ nhìn)
 */
const ContactModal = memo(function ContactModal({
  open,
  session,
  contactLinks,
  onClose,
}) {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;
  const [copied, setCopied] = useState(false);

  const hasFB = !!contactLinks?.facebook?.trim();
  const hasZalo = !!contactLinks?.zalo?.trim();

  const scheduleGroups = getSessionScheduleGroups(session);
  const isMultiGroup = scheduleGroups.length > 1;
  const lessons = getSessionFlatLessons(session);
  const sortedDates = [...(session?.studyDates ?? [])].sort(
    (a, b) => new Date(a) - new Date(b),
  );
  const courseTitle = session?.campaignId?.title || "";
  const remainingSlots = session
    ? Math.max(0, (session.maxCapacity ?? 0) - (session.currentBooked ?? 0))
    : 0;

  const buildCopyText = useCallback(() => {
    if (!session) return "";
    if (isMultiGroup) {
      const lessonLines = lessons.map(
        (l) =>
          `  • Buổi ${l.lessonNumber}: Ngày ${dayjs(l.date).format("DD/MM/YYYY")} (${l.timeSlot})`,
      );
      const lines = [
        "Xin chào, mình muốn đăng ký lớp học:",
        courseTitle ? `- Khóa học: ${courseTitle}` : null,
        `- Mã lớp: ${session.classCode}${session.campaignMonth ? ` (Tháng ${session.campaignMonth})` : ""}`,
        "- Lịch học chi tiết:",
        ...lessonLines,
      ].filter(Boolean);
      return lines.join("\n");
    }

    const fullDates = sortedDates
      .map((d) => dayjs(d).format("DD/MM/YYYY"))
      .join(", ");
    const lines = [
      "Xin chào, mình muốn đăng ký lớp học:",
      courseTitle ? `- Khóa học: ${courseTitle}` : null,
      `- Mã lớp: ${session.classCode}${session.campaignMonth ? ` (Tháng ${session.campaignMonth})` : ""}`,
      `- Giờ học: ${scheduleGroups[0]?.timeSlot || session.timeSlot}`,
      `- Ngày học: ${fullDates}`,
    ].filter(Boolean);
    return lines.join("\n");
  }, [session, isMultiGroup, lessons, scheduleGroups, sortedDates, courseTitle]);

  const copyToClipboard = useCallback(
    async (showNotice = true) => {
      const text = buildCopyText();
      if (!text) return;

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const textarea = document.createElement("textarea");
          textarea.value = text;
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand("copy");
          document.body.removeChild(textarea);
        }
        setCopied(true);
        if (showNotice) {
          message.success("Đã sao chép thông tin lớp học");
        }
        setTimeout(() => setCopied(false), 2500);
      } catch {
        if (showNotice) {
          message.error("Không thể sao chép, vui lòng thử lại");
        }
      }
    },
    [buildCopyText],
  );

  const handleClose = useCallback(() => {
    setCopied(false);
    onClose?.();
  }, [onClose]);

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#111217",
          colorTextBase: "#111217",
          colorBgElevated: "#FFFFFF",
          fontFamily: '"Be Vietnam Pro", "Inter", sans-serif',
        },
      }}
    >
      <Modal
        open={open}
        onCancel={handleClose}
        footer={null}
        width={isMobile ? "calc(100vw - 24px)" : 580}
        destroyOnHidden
        centered
        className="user-theme-modal"
        style={
          isMobile
            ? { maxWidth: "calc(100vw - 24px)", margin: "0 auto" }
            : undefined
        }
        styles={{
          mask: {
            backgroundColor: "rgba(17, 18, 23, 0.56)",
            backdropFilter: "blur(6px)",
          },
          content: {
            padding: isMobile ? "18px 16px 20px" : "28px 32px 30px",
          },
          header: {
            marginBottom: isMobile ? 12 : 18,
          },
          body: {
            paddingTop: 0,
          },
        }}
        title={
          <div style={{ paddingRight: 28 }}>
            <Text
              strong
              style={{
                fontSize: isMobile ? 17.5 : 22,
                color: "#111217",
                letterSpacing: "-0.02em",
                display: "block",
                lineHeight: 1.25,
                fontWeight: 700,
              }}
            >
              Đăng ký lớp học
            </Text>
            <Text
              style={{
                fontSize: isMobile ? 12.5 : 14,
                color: "rgba(17, 18, 23, 0.55)",
                fontWeight: 400,
                display: "block",
                marginTop: 4,
              }}
            >
              Kiểm tra thông tin ca học và gửi tư vấn
            </Text>
          </div>
        }
      >
        {session && (
          <>
            <div
              style={{
                background: "#F4F6F8",
                border: "1px solid rgba(17, 18, 23, 0.08)",
                borderRadius: 16,
                padding: isMobile ? "12px" : "20px",
                marginBottom: isMobile ? 12 : 16,
              }}
            >
              {/* Hàng 1: Mã lớp + Tên khóa học & Pill chỗ trống đơn sắc */}
              <Flex
                justify="space-between"
                align="center"
                gap={10}
                style={{
                  paddingBottom: isMobile ? 12 : 14,
                  marginBottom: isMobile ? 12 : 14,
                  borderBottom: "1px solid rgba(17, 18, 23, 0.08)",
                }}
              >
                <Flex align="center" gap={10} style={{ minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      backgroundColor: "#111217",
                      color: "#DFE5EB",
                      fontWeight: 700,
                      fontSize: isMobile ? 12 : 13,
                      padding: isMobile ? "3px 9px" : "4px 11px",
                      borderRadius: 8,
                      flexShrink: 0,
                      letterSpacing: "0.03em",
                      lineHeight: "18px",
                    }}
                  >
                    {session.classCode}
                  </span>
                  <Text
                    strong
                    style={{
                      fontSize: isMobile ? 14 : 16.5,
                      color: "#111217",
                      letterSpacing: "-0.015em",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {courseTitle || `Lớp ${session.classCode}`}
                  </Text>
                </Flex>

                {remainingSlots > 0 && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: isMobile ? 11.5 : 12.5,
                      fontWeight: 600,
                      color: "#111217",
                      background: "#FFFFFF",
                      border: "1px solid rgba(17, 18, 23, 0.12)",
                      padding: isMobile ? "3px 10px" : "4px 12px",
                      borderRadius: 999,
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: "#111217",
                        display: "inline-block",
                      }}
                    />
                    Còn {remainingSlots} chỗ
                  </span>
                )}
              </Flex>

              {/* Hàng 2: Lưới các buổi học */}
              {lessons.length > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: isMobile ? 7 : 12,
                  }}
                >
                  {lessons.map((lesson, i) => (
                    <div
                      key={i}
                      style={{
                        background: "#FFFFFF",
                        border: "1px solid rgba(17, 18, 23, 0.08)",
                        borderRadius: 12,
                        padding: isMobile ? "8px 8px" : "12px 14px",
                        display: "flex",
                        flexDirection: "column",
                        gap: isMobile ? 5 : 8,
                        minWidth: 0,
                      }}
                    >
                      <Flex justify="space-between" align="center" gap={6}>
                        <span
                          style={{
                            fontSize: isMobile ? 11.5 : 12.5,
                            color: "rgba(17, 18, 23, 0.55)",
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                          }}
                        >
                          Buổi {lesson.lessonNumber}
                        </span>
                        <span
                          style={{
                            fontSize: isMobile ? 13.5 : 15.5,
                            fontWeight: 700,
                            color: "#111217",
                            letterSpacing: "-0.02em",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {dayjs(lesson.date).format("DD/MM")}
                        </span>
                      </Flex>

                      <div
                        style={{
                          fontSize: isMobile ? 11.5 : 13.5,
                          fontWeight: 600,
                          color: "rgba(17, 18, 23, 0.8)",
                          background: "#F4F6F8",
                          border: "1px solid rgba(17, 18, 23, 0.08)",
                          borderRadius: 8,
                          padding: isMobile ? "3px 5px" : "5px 10px",
                          textAlign: "center",
                          lineHeight: 1.35,
                          fontVariantNumeric: "tabular-nums",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: isMobile ? 4 : 6,
                        }}
                      >
                        <ClockCircleOutlined
                          style={{
                            fontSize: isMobile ? 10.5 : 12.5,
                            color: "rgba(17, 18, 23, 0.45)",
                            flexShrink: 0,
                          }}
                        />
                        <span
                          style={{
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {lesson.timeSlot || session.timeSlot}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Nút sao chép thông tin */}
            <Button
              block
              onClick={() => copyToClipboard(true)}
              icon={copied ? <CheckOutlined /> : <CopyOutlined />}
              className={`user-modal-outline-btn ${copied ? "is-copied" : ""}`}
              style={{
                height: isMobile ? 40 : 44,
                borderRadius: 10,
                marginBottom: isMobile ? 16 : 18,
                fontWeight: 600,
                fontSize: isMobile ? 13.5 : 14.5,
                boxShadow: "none",
              }}
            >
              {copied
                ? "Đã sao chép thông tin lớp"
                : "Sao chép thông tin để gửi tư vấn"}
            </Button>
          </>
        )}

        {/* Hướng dẫn ngắn gọn */}
        <Text
          style={{
            display: "block",
            color: "rgba(17, 18, 23, 0.58)",
            fontSize: isMobile ? 13 : 14,
            lineHeight: 1.5,
            marginBottom: isMobile ? 12 : 14,
            textAlign: "center",
          }}
        >
          Nhấn vào kênh liên hệ bên dưới và{" "}
          <strong style={{ color: "#111217" }}>dán thông tin</strong> để chốt
          lịch học.
        </Text>

        {/* Nút liên hệ Facebook & Zalo đơn sắc #111217 */}
        <Flex gap={isMobile ? 10 : 12}>
          <Button
            type="primary"
            icon={<FacebookFilled style={{ fontSize: isMobile ? 15 : 16 }} />}
            href={hasFB ? contactLinks.facebook : undefined}
            target="_blank"
            rel="noopener noreferrer"
            disabled={!hasFB}
            onClick={() => {
              if (!copied) copyToClipboard(false);
            }}
            className="btn-center-content user-modal-primary-btn"
            style={{
              flex: 1,
              height: isMobile ? 42 : 46,
              borderRadius: 10,
              fontWeight: 600,
              fontSize: isMobile ? 14 : 15,
            }}
          >
            Facebook
          </Button>

          <Button
            type="primary"
            icon={<ZaloMonoIcon size={isMobile ? 17 : 18} />}
            href={hasZalo ? contactLinks.zalo : undefined}
            target="_blank"
            rel="noopener noreferrer"
            disabled={!hasZalo}
            onClick={() => {
              if (!copied) copyToClipboard(false);
            }}
            className="btn-center-content user-modal-primary-btn"
            style={{
              flex: 1,
              height: isMobile ? 42 : 46,
              borderRadius: 10,
              fontWeight: 600,
              fontSize: isMobile ? 14 : 15,
            }}
          >
            Zalo
          </Button>
        </Flex>

        {!hasFB && !hasZalo && (
          <Text
            style={{
              display: "block",
              textAlign: "center",
              marginTop: 12,
              fontSize: 12,
              color: "rgba(17, 18, 23, 0.52)",
            }}
          >
            Liên kết liên hệ chưa được cấu hình. Vui lòng quay lại sau.
          </Text>
        )}
      </Modal>
    </ConfigProvider>
  );
});

export default ContactModal;
