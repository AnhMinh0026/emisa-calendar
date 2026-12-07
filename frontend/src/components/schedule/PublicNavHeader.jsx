import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Grid } from "antd";
import PolicyOnboardingGuide from "./PolicyOnboardingGuide";

const NAV_ITEMS = [
  { key: "schedule", label: "Lịch học", path: "/" },
  { key: "feedback", label: "Feedback", path: "/feedback" },
  { key: "policy", label: "Chính sách", path: "/policy" },
];

/**
 * High-Fashion Minimalist Sticky Navbar (#111217 trên nền Hero #DFE5EB -> #F4F6F8)
 * - Trong suốt trên Hero; chuyển sang nền kính mờ #DFE5EB/85 khi cuộn trang
 * - Trái: Logo "EMISA" font Serif in hoa + dòng nhỏ "MAKEUP ACADEMY" bên dưới
 * - Phải: Lịch học, Feedback & Chính sách màu #111217, gạch chân mảnh khi active
 */
const PublicNavHeader = memo(function PublicNavHeader({
  activeTab = "schedule",
  onResetSchedule,
  isDarkHero = false,
}) {
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;
  const [isScrolled, setIsScrolled] = useState(false);
  const policyBtnRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(y > 10);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNav = useCallback(
    (item) => {
      if (item.key === activeTab) {
        if (item.key === "schedule" && onResetSchedule) {
          onResetSchedule();
        } else {
          try {
            window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
          } catch {
            window.scrollTo(0, 0);
          }
        }
        return;
      }
      try {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      } catch {
        window.scrollTo(0, 0);
      }
      navigate(item.path);
    },
    [activeTab, navigate, onResetSchedule],
  );

  const handleOpenPolicy = useCallback(() => {
    handleNav(NAV_ITEMS[2]);
  }, [handleNav]);

  const handleBrandClick = () => {
    if (activeTab === "schedule") {
      if (onResetSchedule) {
        onResetSchedule();
      } else {
        try {
          window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
        } catch {
          window.scrollTo(0, 0);
        }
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
      <header
        className={`user-navbar ${isScrolled ? "is-scrolled" : ""} ${isDarkHero ? "is-on-dark" : ""}`}
      >
        <div
          className="user-navbar-inner"
          style={{
            maxWidth: "var(--user-container, 1240px)",
            margin: "0 auto",
            height: "var(--user-nav-h, 74px)",
            padding: isMobile ? "0 16px" : "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: isMobile ? 10 : 16,
          }}
        >
          {/* Left: EMISA Serif Brand Mark + MAKEUP ACADEMY */}
          <button
            type="button"
            onClick={handleBrandClick}
            className="user-navbar-brand"
            aria-label="EMISA Makeup Academy Trang chủ"
          >
            <span
              className="user-navbar-brand-title"
              style={{
                fontSize: isMobile ? 22 : 28,
              }}
            >
              EMISA
            </span>
            <span
              className="user-navbar-brand-sub"
              style={{
                fontSize: isMobile ? 7.5 : 8.5,
              }}
            >
              MAKEUP ACADEMY
            </span>
          </button>

          {/* Right: Minimalist Editorial Navigation */}
          <nav
            aria-label="Điều hướng khách hàng"
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: "100%",
              gap: isMobile ? 16 : 34,
              flexShrink: 0,
            }}
          >
            {NAV_ITEMS.map((item) => {
              const isActive = item.key === activeTab;
              return (
                <button
                  key={item.key}
                  ref={item.key === "policy" ? policyBtnRef : undefined}
                  type="button"
                  onClick={() => handleNav(item)}
                  className={`user-navbar-tab ${isActive ? "is-active" : ""}`}
                  style={{
                    fontSize: isMobile ? 13 : 14.5,
                    fontWeight: isActive ? 700 : 500,
                    letterSpacing: "0.005em",
                  }}
                >
                  {item.label}
                  <span className="user-navbar-tab-line" aria-hidden="true" />
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <PolicyOnboardingGuide
        targetRef={policyBtnRef}
        activeTab={activeTab}
        onOpenPolicy={handleOpenPolicy}
      />
    </>
  );
});

export default PublicNavHeader;
