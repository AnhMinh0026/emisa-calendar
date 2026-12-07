import { memo, useMemo } from "react";
import { Grid } from "antd";
import {
  EnvironmentOutlined,
  PhoneOutlined,
  ClockCircleOutlined,
  FacebookFilled,
  ExportOutlined,
} from "@ant-design/icons";

/**
 * Biểu tượng Zalo nét mảnh đồng bộ tông trắng/đỏ đô
 */
function ZaloLineIcon({ size = 15 }) {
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
 * Tự động lấy số điện thoại từ contactLinks.phone hoặc trích từ link zalo.me/09xxxxxxxx
 */
function extractPhoneInfo(contactLinks) {
  const rawPhone = String(contactLinks?.phone || "").trim();
  if (rawPhone) {
    const digits = rawPhone.replace(/[^\d+]/g, "");
    return { display: rawPhone, href: digits ? `tel:${digits}` : "" };
  }

  const zaloUrl = String(contactLinks?.zalo || "").trim();
  const match = zaloUrl.match(/zalo\.me\/(\+?\d{9,12})/i);
  if (match?.[1]) {
    const raw = match[1];
    const clean = raw.replace(/^(\+?84)/, "0");
    const formatted =
      clean.length === 10
        ? `${clean.slice(0, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}`
        : raw;
    return { display: formatted, href: `tel:${clean}` };
  }

  return null;
}

/**
 * Luxury Editorial Footer phía User — Hiển thị thông tin thương hiệu, địa chỉ Studio,
 * số điện thoại / giờ hoạt động và các kênh liên hệ tư vấn trực tiếp.
 */
const UserFooter = memo(function UserFooter({ contactLinks }) {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;
  const isTablet = !screens.md;

  const fbUrl = contactLinks?.facebook?.trim() || "";
  const zaloUrl = contactLinks?.zalo?.trim() || "";
  const studioAddress = contactLinks?.address?.trim() || "";
  const customMapUrl = contactLinks?.mapUrl?.trim() || "";

  const resolvedMapUrl = useMemo(() => {
    if (customMapUrl) return customMapUrl;
    if (studioAddress) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(studioAddress)}`;
    }
    return "";
  }, [customMapUrl, studioAddress]);

  const phoneInfo = useMemo(
    () => extractPhoneInfo(contactLinks),
    [contactLinks],
  );

  const currentYear = new Date().getFullYear();

  return (
    <footer
      className="user-footer"
      style={{
        position: "relative",
        zIndex: 3,
        marginTop: isMobile ? 36 : 64,
        padding: isMobile ? "38px 18px 88px" : "52px 24px 36px",
      }}
    >
      <div style={{ maxWidth: "var(--user-container, 1240px)", margin: "0 auto" }}>
        {/* Nội dung chính 3 cột cân đối */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isTablet
              ? "1fr"
              : "minmax(0, 1.15fr) minmax(0, 1.25fr) minmax(0, 0.95fr)",
            gap: isMobile ? 28 : 40,
            alignItems: "start",
          }}
        >
          {/* Cột 1: Thương hiệu EMISA */}
          <div>
            <div
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: 28,
                fontWeight: 600,
                letterSpacing: "0.1em",
                color: "var(--ice-text)",
                textTransform: "uppercase",
                lineHeight: 0.95,
              }}
            >
              EMISA
            </div>
            <div
              style={{
                fontSize: 9.5,
                fontWeight: 600,
                letterSpacing: "0.24em",
                textTransform: "uppercase",
                color: "var(--ice-text-soft)",
                marginTop: 6,
              }}
            >
              MAKEUP ACADEMY
            </div>
            <p
              style={{
                fontSize: 13,
                lineHeight: 1.68,
                color: "var(--ice-text-soft)",
                marginTop: 14,
                marginBottom: 0,
                maxWidth: 340,
              }}
            >
              Học viện đào tạo trang điểm chuyên nghiệp &amp; cá nhân 1:1 — Chú
              trọng thực hành bài bản, tinh tế và cập nhật xu hướng mới nhất.
            </p>
          </div>

          {/* Cột 2: Địa chỉ Studio, Hotline & Giờ hoạt động */}
          <div>
            <div className="user-footer-heading">THÔNG TIN LIÊN HỆ</div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 12,
                marginTop: 14,
              }}
            >
              {/* Địa chỉ Studio */}
              <div className="user-footer-info-row">
                <span className="user-footer-icon">
                  <EnvironmentOutlined />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="user-footer-label">Địa chỉ Studio</div>
                  {studioAddress ? (
                    resolvedMapUrl ? (
                      <a
                        href={resolvedMapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="user-footer-link"
                      >
                        <span>{studioAddress}</span>
                        <ExportOutlined
                          style={{
                            fontSize: 11,
                            marginLeft: 6,
                            opacity: 0.72,
                          }}
                        />
                      </a>
                    ) : (
                      <div className="user-footer-value">{studioAddress}</div>
                    )
                  ) : (
                    <div className="user-footer-value" style={{ opacity: 0.78 }}>
                      Đang cập nhật địa chỉ Studio
                    </div>
                  )}
                </div>
              </div>

              {/* Số điện thoại / Hotline */}
              <div className="user-footer-info-row">
                <span className="user-footer-icon">
                  <PhoneOutlined />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="user-footer-label">Hotline / Zalo</div>
                  {phoneInfo ? (
                    <a href={phoneInfo.href} className="user-footer-link">
                      {phoneInfo.display}
                    </a>
                  ) : zaloUrl ? (
                    <a
                      href={zaloUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="user-footer-link"
                    >
                      Nhắn tin tư vấn qua Zalo
                      <ExportOutlined
                        style={{ fontSize: 11, marginLeft: 6, opacity: 0.72 }}
                      />
                    </a>
                  ) : (
                    <div className="user-footer-value" style={{ opacity: 0.78 }}>
                      Liên hệ trực tiếp qua Fanpage &amp; Zalo
                    </div>
                  )}
                </div>
              </div>

              {/* Giờ hoạt động */}
              <div className="user-footer-info-row">
                <span className="user-footer-icon">
                  <ClockCircleOutlined />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="user-footer-label">Giờ tư vấn &amp; học</div>
                  <div className="user-footer-value">
                    08:30 – 23:00 · Tất cả các ngày trong tuần
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cột 3: Kết nối nhanh Facebook / Zalo / Bản đồ */}
          <div>
            <div className="user-footer-heading">KẾT NỐI &amp; TƯ VẤN</div>
            <p
              style={{
                fontSize: 13,
                lineHeight: 1.6,
                color: "var(--ice-text-soft)",
                marginTop: 14,
                marginBottom: 16,
              }}
            >
              Cần tư vấn chọn khóa học phù hợp hoặc giữ lịch học sớm? Nhắn trực
              tiếp cho EMISA nhé.
            </p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              {fbUrl && (
                <a
                  href={fbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="user-footer-btn"
                >
                  <FacebookFilled style={{ fontSize: 14 }} />
                  <span>Facebook</span>
                </a>
              )}

              {zaloUrl && (
                <a
                  href={zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="user-footer-btn"
                >
                  <ZaloLineIcon size={15} />
                  <span>Zalo</span>
                </a>
              )}

              {resolvedMapUrl && (
                <a
                  href={resolvedMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="user-footer-btn"
                >
                  <EnvironmentOutlined style={{ fontSize: 14 }} />
                  <span>Chỉ đường</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Thanh bản quyền mảnh phía dưới */}
        <div
          style={{
            marginTop: isMobile ? 28 : 40,
            paddingTop: 18,
            borderTop: "1px solid rgba(223, 229, 235, 0.14)",
            display: "flex",
            flexDirection: isMobile ? "column" : "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            fontSize: 12,
            color: "rgba(223, 229, 235, 0.55)",
            textAlign: isMobile ? "center" : "left",
          }}
        >
          <span>© {currentYear} EMISA Makeup Academy. All rights reserved.</span>
          <span style={{ letterSpacing: "0.06em" }}>
            Professional Makeup Training
          </span>
        </div>
      </div>
    </footer>
  );
});

export default UserFooter;
