import { memo, useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Modal, ConfigProvider, Flex, Typography, message } from "antd";
import {
  FacebookFilled,
  EnvironmentFilled,
  CloseOutlined,
  CustomerServiceOutlined,
  CompassOutlined,
  ExportOutlined,
  RightOutlined,
} from "@ant-design/icons";
import MagneticButton from "./MagneticButton";

const { Text } = Typography;

/**
 * Biểu tượng Zalo Duotone sắc nét (giữ 100% bảng màu #59070D & #FFF0DC)
 */
function ZaloDuotoneIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ display: "block" }}
    >
      <path
        d="M12 2.75C6.75 2.75 2.5 6.53 2.5 11.2C2.5 13.79 3.82 16.11 5.91 17.66C5.67 19.01 4.96 20.38 4.46 21.05C4.29 21.28 4.48 21.6 4.76 21.55C6.56 21.23 8.15 20.43 9.21 19.6C10.1 19.83 11.03 19.95 12 19.95C17.25 19.95 21.5 16.17 21.5 11.5C21.5 6.83 17.25 2.75 12 2.75Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 8.8H14.9L8.7 14.9H15.3"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Trích xuất URL src từ mã <iframe> Google Maps hoặc tự động tạo link embed từ Địa chỉ Studio
 */
function resolveMapEmbedSrc(rawEmbed = "", fallbackAddress = "") {
  const trimmed = String(rawEmbed || "").trim();
  if (trimmed) {
    const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
    const candidate = srcMatch ? srcMatch[1].trim() : trimmed;
    if (/^https?:\/\//i.test(candidate)) {
      return candidate;
    }
  }
  const addr = String(fallbackAddress || "").trim();
  if (addr) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(addr)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }
  return "";
}

/**
 * Nút tròn nổi Hỗ trợ (FAB góc dưới bên phải) — Duotone #FFF0DC & #59070D + Magnetic Hover
 */
const FloatingContactWidget = memo(function FloatingContactWidget({
  contactLinks,
}) {
  const [open, setOpen] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const containerRef = useRef(null);

  const fbUrl = contactLinks?.facebook?.trim() || "";
  const zaloUrl = contactLinks?.zalo?.trim() || "";
  const studioAddress = contactLinks?.address?.trim() || "";
  const customMapUrl = contactLinks?.mapUrl?.trim() || "";
  const rawMapEmbed = contactLinks?.mapEmbed?.trim() || "";

  const resolvedMapUrl = useMemo(
    () =>
      customMapUrl ||
      (studioAddress
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(studioAddress)}`
        : "https://www.google.com/maps"),
    [customMapUrl, studioAddress],
  );

  const embedMapSrc = useMemo(
    () => resolveMapEmbedSrc(rawMapEmbed, studioAddress),
    [rawMapEmbed, studioAddress],
  );

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [open]);

  const handleSelectFacebook = useCallback(() => {
    setOpen(false);
    if (!fbUrl) {
      message.info("Link Facebook đang được cập nhật.");
      return;
    }
    window.open(fbUrl, "_blank", "noopener,noreferrer");
  }, [fbUrl]);

  const handleSelectZalo = useCallback(() => {
    setOpen(false);
    if (!zaloUrl) {
      message.info("Link Zalo đang được cập nhật.");
      return;
    }
    window.open(zaloUrl, "_blank", "noopener,noreferrer");
  }, [zaloUrl]);

  const handleSelectAddress = useCallback(() => {
    setOpen(false);
    setAddressModalOpen(true);
  }, []);

  const menuOptions = [
    {
      key: "facebook",
      id: "btn-floating-facebook",
      title: "Facebook",
      subtitle: "Nhắn tin qua Fanpage",
      onClick: handleSelectFacebook,
      delayOpen: "80ms",
      delayClose: "0ms",
      icon: <FacebookFilled style={{ color: "var(--cream-main)", fontSize: 17 }} />,
    },
    {
      key: "zalo",
      id: "btn-floating-zalo",
      title: "Zalo",
      subtitle: "Chat tư vấn trực tiếp",
      onClick: handleSelectZalo,
      delayOpen: "40ms",
      delayClose: "35ms",
      icon: (
        <span style={{ color: "var(--cream-main)", display: "inline-flex" }}>
          <ZaloDuotoneIcon size={18} />
        </span>
      ),
    },
    {
      key: "address",
      id: "btn-floating-address",
      title: "Địa chỉ Studio",
      subtitle: studioAddress || "Xem bản đồ & chỉ đường",
      onClick: handleSelectAddress,
      delayOpen: "0ms",
      delayClose: "70ms",
      icon: (
        <EnvironmentFilled style={{ color: "var(--cream-main)", fontSize: 17 }} />
      ),
    },
  ];

  return (
    <>
      <div ref={containerRef} className="user-fab-wrap">
        {/* Speed-Dial Menu Items (Duotone #FFF0DC cards + #59070D icon badges) */}
        <div
          aria-hidden={!open}
          style={{
            marginBottom: 14,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 10,
            pointerEvents: open ? "auto" : "none",
          }}
        >
          {menuOptions.map((item) => (
            <button
              key={item.key}
              type="button"
              id={item.id}
              onClick={item.onClick}
              className="user-fab-item"
              style={{
                opacity: open ? 1 : 0,
                transform: open
                  ? "translateY(0) scale(1)"
                  : "translateY(16px) scale(0.86)",
                transitionDelay: open ? item.delayOpen : item.delayClose,
              }}
            >
              <Flex align="center" gap={11} style={{ minWidth: 0, flex: 1 }}>
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    background: "var(--red-main)",
                    boxShadow: "0 6px 14px -4px rgba(54, 3, 7, 0.45)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 700,
                      color: "var(--red-main)",
                      lineHeight: 1.25,
                      letterSpacing: "-0.015em",
                    }}
                  >
                    {item.title}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: "var(--red-soft)",
                      lineHeight: 1.3,
                      marginTop: 2,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </Flex>
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  background: "rgba(89, 7, 13, 0.08)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <RightOutlined style={{ fontSize: 10, color: "var(--red-main)" }} />
              </span>
            </button>
          ))}
        </div>

        {/* Nút tròn Hỗ trợ (FAB nền #FFF0DC, icon tai nghe #59070D + Magnetic Hover) */}
        <MagneticButton
          id="btn-floating-contact-toggle"
          aria-label="Thông tin liên hệ và địa chỉ"
          onClick={() => setOpen((prev) => !prev)}
          className="user-fab-btn"
          strength={0.34}
          maxOffset={9}
          style={{
            pointerEvents: "auto",
            background: open ? "var(--red-dark)" : "var(--cream-main)",
            color: open ? "var(--cream-main)" : "var(--red-main)",
            border: open
              ? "1.5px solid var(--cream-line)"
              : "1.5px solid rgba(89, 7, 13, 0.14)",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)",
              transform: open
                ? "rotate(90deg) scale(0.92)"
                : "rotate(0deg) scale(1)",
            }}
          >
            {open ? (
              <CloseOutlined className="user-fab-icon-close" />
            ) : (
              <CustomerServiceOutlined className="user-fab-icon-headset" />
            )}
          </span>
        </MagneticButton>
      </div>

      {/* Modal Địa chỉ Studio & Bản đồ (100% Duotone #FFF0DC / #59070D) */}
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: "#59070D",
            colorTextBase: "#59070D",
            colorBgElevated: "#FFFFFF",
            fontFamily: '"Be Vietnam Pro", "Inter", sans-serif',
          },
        }}
      >
        <Modal
          open={addressModalOpen}
          onCancel={() => setAddressModalOpen(false)}
          footer={null}
          width={480}
          centered
          destroyOnHidden
          className="user-theme-modal"
          styles={{
            mask: {
              backgroundColor: "rgba(54, 3, 7, 0.72)",
              backdropFilter: "blur(6px)",
            },
            content: {
              padding: "22px 24px 24px",
            },
          }}
          title={
            <Flex align="center" gap={11}>
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: "var(--red-main)",
                  color: "var(--cream-main)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 17,
                  flexShrink: 0,
                  boxShadow: "0 6px 14px -4px rgba(54, 3, 7, 0.45)",
                }}
              >
                <EnvironmentFilled />
              </span>
              <div>
                <Text
                  strong
                  style={{
                    fontSize: 18,
                    color: "var(--red-main)",
                    display: "block",
                    lineHeight: 1.25,
                    letterSpacing: "-0.02em",
                    fontWeight: 800,
                  }}
                >
                  Địa chỉ Studio
                </Text>
                <Text
                  style={{
                    fontSize: 12.5,
                    color: "var(--red-soft)",
                    fontWeight: 400,
                  }}
                >
                  Nhấn vào địa chỉ hoặc bản đồ để xem chỉ đường
                </Text>
              </div>
            </Flex>
          }
        >
          {studioAddress ? (
            <a
              href={resolvedMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="user-address-link"
              id="link-studio-address-text"
              style={{ marginTop: 14, marginBottom: 14 }}
            >
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: "var(--red-main)",
                  lineHeight: 1.45,
                }}
              >
                {studioAddress}
              </div>

              <Flex
                justify="space-between"
                align="center"
                gap={8}
                style={{ marginTop: 8 }}
              >
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--red-soft)",
                    fontWeight: 600,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <CompassOutlined />
                  <span>Chạm để mở vị trí trên Google Maps</span>
                </div>

                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    background: "var(--red-main)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--cream-main)",
                    flexShrink: 0,
                  }}
                >
                  <ExportOutlined style={{ fontSize: 11.5 }} />
                </span>
              </Flex>
            </a>
          ) : (
            <div
              style={{
                background: "rgba(89, 7, 13, 0.05)",
                border: "1px solid var(--red-line)",
                borderRadius: 14,
                padding: "14px 16px",
                marginTop: 14,
                marginBottom: 14,
                fontSize: 13.5,
                color: "var(--red-soft)",
                lineHeight: 1.55,
              }}
            >
              Địa chỉ Studio đang được cập nhật. Bạn vui lòng nhắn tin qua
              Facebook hoặc Zalo để được hướng dẫn chi tiết nhé!
            </div>
          )}

          {embedMapSrc && (
            <div
              style={{
                borderRadius: 14,
                overflow: "hidden",
                border: "1px solid var(--red-line)",
                height: 240,
                background: "rgba(89, 7, 13, 0.08)",
              }}
            >
              <iframe
                title="Bản đồ vị trí Studio"
                src={embedMapSrc}
                width="100%"
                height="100%"
                style={{ border: 0, display: "block" }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
        </Modal>
      </ConfigProvider>
    </>
  );
});

export default FloatingContactWidget;
