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
          colorPrimary: "#1D1D1F",
          colorTextBase: "#1D1D1F",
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
        className="user-theme-modal is-light-modal"
        style={
          isMobile
            ? { maxWidth: "calc(100vw - 24px)", margin: "0 auto" }
            : undefined
        }
        styles={{
          mask: {
            backgroundColor: "rgba(54, 3, 7, 0.72)",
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
                color: "#1D1D1F",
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
                color: "#8E8E93",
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
                background: "#FAFAFC",
                border: "1px solid #E5E5EA",
                borderRadius: 16,
                padding: isMobile ? "12px" : "20px",
                marginBottom: isMobile ? 12 : 16,
              }}
            >
              {/* Hàng 1: Mã lớp + Tên khóa học & Pill chỗ trống xanh lá */}
              <Flex
                justify="space-between"
                align="center"
                gap={10}
                style={{
                  paddingBottom: isMobile ? 12 : 14,
                  marginBottom: isMobile ? 12 : 14,
                  borderBottom: "1px solid #EFEFF4",
                }}
              >
                <Flex align="center" gap={10} style={{ minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      backgroundColor: "#1D1D1F",
                      color: "#FFFFFF",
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
                      color: "#1D1D1F",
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
                      color: "#15803D",
                      background: "#ECFDF3",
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
                        background: "#22C55E",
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
                        border: "1px solid #ECECEE",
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
                            color: "#8E8E93",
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
                            color: "#1D1D1F",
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
                          color: "#3A3A3C",
                          background: "#FAFAFC",
                          border: "1px solid #E5E5EA",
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
                            color: "#8E8E93",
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
              style={{
                height: isMobile ? 40 : 44,
                borderRadius: 10,
                marginBottom: isMobile ? 16 : 18,
                fontWeight: 600,
                fontSize: isMobile ? 13.5 : 14.5,
                background: copied ? "#ECFDF3" : "#FFFFFF",
                color: copied ? "#15803D" : "#1D1D1F",
                borderColor: copied ? "#BBF7D0" : "#E5E5EA",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
                transition: "all 0.2s ease",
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
            color: "#8E8E93",
            fontSize: isMobile ? 13 : 14,
            lineHeight: 1.5,
            marginBottom: isMobile ? 12 : 14,
            textAlign: "center",
          }}
        >
          Nhấn vào kênh liên hệ bên dưới và{" "}
          <strong style={{ color: "#1D1D1F" }}>dán thông tin</strong> để chốt
          lịch học.
        </Text>

        {/* Nút liên hệ Facebook & Zalo */}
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
            className="btn-center-content"
            style={{
              flex: 1,
              height: isMobile ? 42 : 46,
              borderRadius: 10,
              background: hasFB ? "#1877F2" : undefined,
              borderColor: hasFB ? "#1877F2" : undefined,
              fontWeight: 600,
              fontSize: isMobile ? 14 : 15,
              boxShadow: "none",
            }}
          >
            Facebook
          </Button>

          <Button
            type="primary"
            icon={
              <img
                src="/icons8-zalo-48.png"
                alt="Zalo"
                style={{
                  width: isMobile ? 18 : 20,
                  height: isMobile ? 18 : 20,
                  objectFit: "contain",
                  display: "block",
                  opacity: hasZalo ? 1 : 0.45,
                  filter: hasZalo ? "none" : "grayscale(100%)",
                }}
              />
            }
            href={hasZalo ? contactLinks.zalo : undefined}
            target="_blank"
            rel="noopener noreferrer"
            disabled={!hasZalo}
            onClick={() => {
              if (!copied) copyToClipboard(false);
            }}
            className="btn-center-content"
            style={{
              flex: 1,
              height: isMobile ? 42 : 46,
              borderRadius: 10,
              background: hasZalo ? "#0068FF" : undefined,
              borderColor: hasZalo ? "#0068FF" : undefined,
              fontWeight: 600,
              fontSize: isMobile ? 14 : 15,
              boxShadow: "none",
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
              color: "#8E8E93",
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
