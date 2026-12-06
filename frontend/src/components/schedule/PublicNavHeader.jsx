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
 * Minimalist Luxury Duotone Sticky Navbar for User Pages
 * - Transparent on top of the wine-red Hero; frosted wine-red blur (backdrop-filter: blur(12px)) on scroll
 * - Left: Bold uppercase EMISA in Warm Cream (#FFF0DC)
 * - Right: Lịch học, Feedback & Chính sách (kèm chỉ dẫn lần đầu trong phiên)
 */
const PublicNavHeader = memo(function PublicNavHeader({
  activeTab = "schedule",
  onResetSchedule,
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
      <header className={`user-navbar ${isScrolled ? "is-scrolled" : ""}`}>
        <div
          style={{
            maxWidth: 1240,
            margin: "0 auto",
            height: isMobile ? 58 : 66,
            padding: isMobile ? "0 16px" : "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: isMobile ? 10 : 16,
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
                fontSize: isMobile ? 16 : 19,
                fontWeight: 800,
                letterSpacing: isMobile ? "0.18em" : "0.24em",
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
              gap: isMobile ? 16 : 32,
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

      <PolicyOnboardingGuide
        targetRef={policyBtnRef}
        activeTab={activeTab}
        onOpenPolicy={handleOpenPolicy}
      />
    </>
  );
});

export default PublicNavHeader;
