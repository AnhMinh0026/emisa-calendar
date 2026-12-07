import { memo } from "react";
import { Grid } from "antd";

/**
 * Tab chọn Tháng (Trắng tinh khiết trên dải đỏ đô sẫm toàn chiều ngang)
 */
const MonthTab = memo(function MonthTab({ monthKey, active, onClick, id }) {
  const parts = String(monthKey).split("/");
  const mm = parts[0] || monthKey;
  const yyyy = parts[1] || "";

  return (
    <div
      id={id}
      onClick={onClick}
      className={`user-month-tab ${active ? "is-active" : ""}`}
    >
      <span
        style={{
          fontSize: 14.5,
          fontWeight: active ? 700 : 500,
          letterSpacing: "-0.01em",
        }}
      >
        Tháng {mm}
      </span>
      {yyyy && (
        <span
          style={{
            fontSize: 12,
            fontWeight: 400,
            color: active ? "var(--ink-main)" : "var(--ink-muted)",
            opacity: active ? 0.85 : 0.72,
          }}
        >
          /{yyyy}
        </span>
      )}

      {/* Thanh gạch chân đen than khi active */}
      <span
        style={{
          position: "absolute",
          bottom: 0,
          left: active ? 14 : "50%",
          right: active ? 14 : "50%",
          height: 2,
          borderRadius: 999,
          background: active ? "var(--ink-main)" : "transparent",
          transition: "all 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
    </div>
  );
});

/**
 * Dải chọn Tháng full-bleed 100% chiều ngang trang web:
 * - Nền đỏ đô sẫm kính mờ + viền trên/dưới kéo tràn 100% chiều rộng viewport
 * - Các tab chữ tháng căn giữa bên trong khung 1200px
 */
const ScheduleMonthBar = memo(function ScheduleMonthBar({
  activeCampaign,
  monthList,
  activeMonth,
  onSelectMonth,
}) {
  const screens = Grid.useBreakpoint();

  if (!activeCampaign || !monthList || monthList.length === 0) {
    return null;
  }

  return (
    <div
      className="user-schedule-filterbar"
      style={{
        width: "100%",
        top: "var(--user-nav-h, 74px)",
      }}
    >
      <div
        style={{
          maxWidth: "var(--user-container, 1240px)",
          margin: "0 auto",
          padding: screens.sm ? "0 24px" : "0 16px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: screens.md ? "center" : "flex-start",
            gap: 4,
            overflowX: "auto",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {monthList.map((mk) => (
            <MonthTab
              key={mk}
              id={`filter-month-${mk}`}
              monthKey={mk}
              active={activeMonth === mk}
              onClick={() => onSelectMonth(mk)}
            />
          ))}
        </div>
      </div>
    </div>
  );
});

export default ScheduleMonthBar;
