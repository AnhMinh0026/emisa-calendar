import { memo, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Typography, Grid } from "antd";
import { T } from "../../constants";

const { Title } = Typography;

const NAV_ITEMS = [
  { key: "schedule", label: "Lịch học", path: "/" },
  { key: "feedback", label: "Feedback", path: "/feedback" },
];

/**
 * Header công khai dùng chung giữa trang Lịch Học và trang Feedback Học Viên:
 * - Tầng trên cùng: Thanh Header Sticky mượt mà trên cả Web & Mobile với hiệu ứng kính mờ
 *   và đổ bóng nhẹ tự động hiện ra khi người dùng bắt đầu cuộn trang.
 * - Tầng dưới: Tiêu đề trang (Lịch Học / Feedback Học Viên) căn giữa.
 */
const PublicNavHeader = memo(function PublicNavHeader({
  title,
  activeTab = "schedule",
}) {
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(y > 8);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNav = (item) => {
    if (item.key === activeTab) return;
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, 0);
    }
    navigate(item.path);
  };

  const handleBrandClick = () => {
    if (activeTab === "schedule") {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      } catch {
        window.scrollTo(0, 0);
      }
      return;
    }
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, 0);
    }
    navigate("/");
  };

  return (
    <>
      {/* ── Thanh Header Sticky trên cùng (Cả PC & Mobile): Trái là EMISA, Phải là menu gạch chân ── */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          background: isScrolled ? "rgba(255, 255, 255, 0.86)" : T.white,
          backdropFilter: isScrolled ? "blur(18px) saturate(180%)" : "none",
          WebkitBackdropFilter: isScrolled
            ? "blur(18px) saturate(180%)"
            : "none",
          borderBottom: isScrolled
            ? "1px solid rgba(0, 0, 0, 0.06)"
            : "1px solid #EFEFF4",
          boxShadow: isScrolled
            ? "0 6px 24px -10px rgba(0, 0, 0, 0.08)"
            : "0 0 0 0 rgba(0, 0, 0, 0)",
          transition:
            "background 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease",
        }}
      >
        <div
          style={{
            maxWidth: 1240,
            margin: "0 auto",
            height: isMobile ? 58 : 62,
            padding: isMobile ? "0 18px" : "0 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          {/* Tên thương hiệu bên trái */}
          <button
            type="button"
            onClick={handleBrandClick}
            style={{
              border: "none",
              background: "transparent",
              padding: 0,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "baseline",
              gap: 6,
            }}
          >
            <span
              style={{
                fontSize: isMobile ? 17.5 : 19,
                fontWeight: 800,
                letterSpacing: isMobile ? 2.4 : 3,
                color: T.black,
                lineHeight: 1,
                fontFamily: "inherit",
              }}
            >
              EMISA
            </span>
          </button>

          {/* Menu chữ gạch chân đen bên phải */}
          <nav
            aria-label="Điều hướng khách hàng"
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: "100%",
              gap: isMobile ? 22 : 30,
              flexShrink: 0,
            }}
          >
            {NAV_ITEMS.map((item) => {
              const isActive = item.key === activeTab;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNav(item)}
                  className={`public-nav-tab ${isActive ? "active" : ""}`}
                  style={{
                    position: "relative",
                    border: "none",
                    background: "transparent",
                    height: "100%",
                    padding: "0 2px",
                    display: "inline-flex",
                    alignItems: "center",
                    fontSize: isMobile ? 14 : 14.5,
                    fontWeight: isActive ? 700 : 500,
                    letterSpacing: -0.2,
                    color: isActive ? T.black : "#8E8E93",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    transition: "color 0.2s ease",
                  }}
                >
                  {item.label}
                  <span
                    style={{
                      position: "absolute",
                      bottom: -1,
                      left: isActive ? 0 : "50%",
                      right: isActive ? 0 : "50%",
                      height: 2,
                      borderRadius: 2,
                      background: isActive ? T.black : "transparent",
                      transition: "all 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* ── Phần Tiêu đề lớn nằm bên dưới Header ── */}
      {title && (
        <div
          style={{
            background: T.white,
            padding: isMobile ? "22px 18px 2px" : "34px 24px 4px",
            textAlign: "center",
          }}
        >
          <Title
            level={1}
            style={{
              color: T.black,
              margin: 0,
              fontWeight: 700,
              fontSize: isMobile ? 28 : "clamp(32px, 4.5vw, 44px)",
              letterSpacing: isMobile ? -1 : -1.4,
              lineHeight: 1.14,
              fontFamily: "inherit",
            }}
          >
            {title}
          </Title>
        </div>
      )}
    </>
  );
});

export default PublicNavHeader;
