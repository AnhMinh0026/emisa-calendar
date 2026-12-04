import { memo, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Grid } from "antd";

const NAV_ITEMS = [
  { key: "schedule", label: "Lịch học", path: "/" },
  { key: "feedback", label: "Feedback", path: "/feedback" },
];

/**
 * Minimalist Luxury Duotone Sticky Navbar for User Pages
 * - Transparent on top of the wine-red Hero; frosted wine-red blur (backdrop-filter: blur(12px)) on scroll
 * - Left: Bold uppercase EMISA in Warm Cream (#FFF0DC)
 * - Right: Lịch học (thin #FFF0DC active underline) & Feedback
 */
const PublicNavHeader = memo(function PublicNavHeader({
  activeTab = "schedule",
  onResetSchedule,
}) {
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(y > 10);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNav = (item) => {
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
  };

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
    <header className={`user-navbar ${isScrolled ? "is-scrolled" : ""}`}>
      <div
        style={{
          maxWidth: 1240,
          margin: "0 auto",
          height: isMobile ? 58 : 66,
          padding: isMobile ? "0 18px" : "0 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        {/* Left: EMISA Brand Mark */}
        <button
          type="button"
          onClick={handleBrandClick}
          className="user-navbar-brand"
          aria-label="EMISA Trang chủ"
        >
          <span
            style={{
              fontSize: isMobile ? 17 : 19,
              fontWeight: 800,
              letterSpacing: isMobile ? "0.2em" : "0.24em",
              color: "var(--cream-main)",
              lineHeight: 1,
              textTransform: "uppercase",
              fontFamily: "var(--font-body)",
            }}
          >
            EMISA
          </span>
        </button>

        {/* Right: Minimalist Duotone Navigation */}
        <nav
          aria-label="Điều hướng khách hàng"
          style={{
            display: "inline-flex",
            alignItems: "center",
            height: "100%",
            gap: isMobile ? 22 : 34,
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
                className={`user-navbar-tab ${isActive ? "is-active" : ""}`}
                style={{
                  fontSize: isMobile ? 13.5 : 14.5,
                  fontWeight: isActive ? 700 : 500,
                  letterSpacing: "0.01em",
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
  );
});

export default PublicNavHeader;
