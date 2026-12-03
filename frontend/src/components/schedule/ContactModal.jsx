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
import { T } from "../../constants";
import {
  getSessionScheduleGroups,
  getSessionFlatLessons,
} from "../../utils/formatters";

const { Text } = Typography;

/**
 * Modal hiển thị chi tiết ca học & hỗ trợ sao chép thông tin nhanh để gửi qua Facebook / Zalo
 * Đồng bộ ngôn ngữ thiết kế với CustomerSessionCard (Phương án 1)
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

  // Chuẩn bị nội dung tin nhắn mẫu để khách hàng dán trực tiếp vào khung chat tư vấn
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
    <ConfigProvider theme={{ token: { colorPrimary: T.black } }}>
      <Modal
        open={open}
        onCancel={handleClose}
        footer={null}
        width={isMobile ? "calc(100vw - 24px)" : 480}
        destroyOnHidden
        centered
        className="minimal-course-modal"
        style={
          isMobile
            ? { maxWidth: "calc(100vw - 24px)", margin: "0 auto" }
            : undefined
        }
        styles={{
          content: {
            borderRadius: isMobile ? 18 : 20,
            padding: isMobile ? "18px 14px 18px" : "24px 26px 26px",
            boxShadow: "0 24px 48px rgba(0, 0, 0, 0.12)",
          },
          header: {
            marginBottom: isMobile ? 12 : 14,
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
                fontSize: isMobile ? 17.5 : 19,
                color: T.black,
                letterSpacing: -0.3,
                display: "block",
                lineHeight: 1.25,
              }}
            >
              Đăng ký lớp học
            </Text>
            <Text
              style={{
                fontSize: isMobile ? 12.5 : 13,
                color: T.gray3,
                fontWeight: 400,
                display: "block",
                marginTop: 2,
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
                border: `1px solid ${T.gray2}`,
                borderRadius: 16,
                padding: isMobile ? "12px" : "16px",
                marginBottom: 12,
              }}
            >
              {/* ── Hàng 1: Mã lớp (Nền đen) + Tên khóa học & Pill chỗ trống ── */}
              <Flex
                justify="space-between"
                align="center"
                gap={8}
                style={{
                  paddingBottom: 12,
                  marginBottom: 12,
                  borderBottom: "1px solid #EFEFF4",
                }}
              >
                <Flex align="center" gap={8} style={{ minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      backgroundColor: T.black,
                      color: T.white,
                      fontWeight: 700,
                      fontSize: 12,
                      padding: "3px 9px",
                      borderRadius: 8,
                      flexShrink: 0,
                      letterSpacing: 0.3,
                      lineHeight: "18px",
                    }}
                  >
                    {session.classCode}
                  </span>
                  <Text
                    strong
                    style={{
                      fontSize: isMobile ? 14 : 15,
                      color: T.black,
                      letterSpacing: -0.2,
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
                      gap: 5,
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: "#15803D",
                      background: "#ECFDF3",
                      padding: "3px 10px",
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

              {/* ── Hàng 2: Lưới các buổi học đồng bộ 100% (2 buổi / hàng, mỗi ô có Ngày + Khung giờ) ── */}
              {lessons.length > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: isMobile ? 7 : 8,
                  }}
                >
                  {lessons.map((lesson, i) => (
                    <div
                      key={i}
                      style={{
                        background: T.white,
                        border: "1px solid #ECECEE",
                        borderRadius: 11,
                        padding: isMobile ? "8px 8px" : "8px 10px",
                        display: "flex",
                        flexDirection: "column",
                        gap: 5,
                        minWidth: 0,
                      }}
                    >
                      <Flex justify="space-between" align="center" gap={4}>
                        <span
                          style={{
                            fontSize: 11.5,
                            color: T.gray3,
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                          }}
                        >
                          Buổi {lesson.lessonNumber}
                        </span>
                        <span
                          style={{
                            fontSize: 13.5,
                            fontWeight: 700,
                            color: T.black,
                            letterSpacing: -0.2,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {dayjs(lesson.date).format("DD/MM")}
                        </span>
                      </Flex>

                      <div
                        style={{
                          fontSize: isMobile ? 11.5 : 12,
                          fontWeight: 600,
                          color: "#3A3A3C",
                          background: "#FAFAFC",
                          border: "1px solid #E5E5EA",
                          borderRadius: 6,
                          padding: isMobile ? "3px 5px" : "3px 8px",
                          textAlign: "center",
                          lineHeight: 1.35,
                          letterSpacing: isMobile ? -0.3 : -0.2,
                          fontVariantNumeric: "tabular-nums",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: isMobile ? 4 : 5,
                        }}
                      >
                        <ClockCircleOutlined
                          style={{
                            fontSize: isMobile ? 10.5 : 11,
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

            {/* ── Nút sao chép thông tin (Tách riêng bên ngoài khung thông tin lớp) ── */}
            <Button
              block
              onClick={() => copyToClipboard(true)}
              icon={copied ? <CheckOutlined /> : <CopyOutlined />}
              style={{
                height: 40,
                borderRadius: 12,
                marginBottom: 16,
                fontWeight: 600,
                fontSize: 13.5,
                background: copied ? "#ECFDF3" : T.white,
                color: copied ? "#15803D" : T.black,
                borderColor: copied ? "#BBF7D0" : T.gray2,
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
            color: T.gray3,
            fontSize: 13,
            lineHeight: 1.5,
            marginBottom: 12,
            textAlign: "center",
          }}
        >
          Nhấn vào kênh liên hệ bên dưới và{" "}
          <strong style={{ color: T.black }}>dán thông tin</strong> để chốt lịch
          học.
        </Text>

        {/* Nút liên hệ Facebook & Zalo cân đối (tự động copy nếu khách bấm thẳng) */}
        <Flex gap={10}>
          <Button
            type="primary"
            icon={<FacebookFilled style={{ fontSize: 15 }} />}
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
              height: 42,
              borderRadius: 12,
              background: hasFB ? "#1877F2" : undefined,
              borderColor: hasFB ? "#1877F2" : undefined,
              fontWeight: 600,
              fontSize: 14,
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
                  width: 18,
                  height: 18,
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
              height: 42,
              borderRadius: 12,
              background: hasZalo ? "#0068FF" : undefined,
              borderColor: hasZalo ? "#0068FF" : undefined,
              fontWeight: 600,
              fontSize: 14,
              boxShadow: "none",
            }}
          >
            Zalo
          </Button>
        </Flex>

        {/* Hint khi chưa cấu hình */}
        {!hasFB && !hasZalo && (
          <Text
            type="secondary"
            style={{
              display: "block",
              textAlign: "center",
              marginTop: 12,
              fontSize: 12,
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
