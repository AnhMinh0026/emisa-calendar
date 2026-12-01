import { memo } from "react";
import { DatePicker, Grid } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { T } from "../../constants";

/**
 * Tab chọn Tháng (Tầng 2): Thiết kế Minimalist Underline Tab gọn gàng, không lặp icon gây rối mắt
 */
const MonthTab = memo(function MonthTab({ monthKey, active, onClick, id }) {
  const parts = String(monthKey).split("/");
  const mm = parts[0] || monthKey;
  const yyyy = parts[1] || "";

  return (
    <div
      id={id}
      onClick={onClick}
      className={`schedule-month-tab ${active ? "active" : ""}`}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "baseline",
        gap: 3,
        padding: "10px 18px 12px",
        cursor: "pointer",
        flexShrink: 0,
        whiteSpace: "nowrap",
        userSelect: "none",
        color: active ? T.black : T.gray3,
        transition: "color 0.2s ease",
      }}
    >
      <span
        style={{
          fontSize: 14.5,
          fontWeight: active ? 600 : 500,
          letterSpacing: -0.2,
        }}
      >
        Tháng {mm}
      </span>
      {yyyy && (
        <span
          style={{
            fontSize: 12,
            fontWeight: 400,
            color: active ? "#6E6E73" : T.gray4,
          }}
        >
          /{yyyy}
        </span>
      )}

      {/* Thanh gạch chân điểm nhấn khi active */}
      <span
        style={{
          position: "absolute",
          bottom: -1,
          left: active ? 14 : "50%",
          right: active ? 14 : "50%",
          height: 2,
          borderRadius: 2,
          background: active ? T.black : "transparent",
          transition: "all 0.22s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      />
    </div>
  );
});

/**
 * Thanh lọc cố định (Sticky Filter Bar) với nút chọn Khóa học căn giữa màn hình
 */
export default function ScheduleFilterBar({
  activeCampaign,
  onBackToCourses,
  monthList,
  activeMonth,
  onSelectMonth,
  loading,
  sessionCount,
  filterDate,
  onChangeFilterDate,
  defaultPickerValue,
  disabledDateFilter,
}) {
  const screens = Grid.useBreakpoint();

  if (!activeCampaign) {
    return null;
  }

  return (
    <>
      {/* Sticky Filter Bar (Nối liền ngay dưới Header sticky khi đã chọn 1 khóa học) */}
      <div
        style={{
          position: "sticky",
          top: screens.sm ? 61 : 57,
          zIndex: 20,
          background: "rgba(255, 255, 255, 0.9)",
          backdropFilter: "blur(16px) saturate(160%)",
          WebkitBackdropFilter: "blur(16px) saturate(160%)",
          paddingTop: screens.md ? 14 : 10,
          paddingBottom: 0,
          marginBottom: 18,
          marginLeft: -20,
          marginRight: -20,
          paddingLeft: 20,
          paddingRight: 20,
        }}
      >
        {/* Tầng 1: Nút Quay lại tách riêng rõ ràng (Trái) & Tên Khóa học đang xem */}
        {screens.md ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto 1fr",
              alignItems: "center",
              gap: 12,
              marginBottom: monthList.length > 0 ? 14 : 10,
            }}
          >
            <div style={{ justifySelf: "start" }}>
              <button
                type="button"
                id="btn-back-to-courses"
                onClick={onBackToCourses}
                className="schedule-back-btn"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  height: 38,
                  padding: "0 16px 0 13px",
                  borderRadius: 999,
                  background: "#F5F5F7",
                  border: "1px solid #ECECEE",
                  color: T.black,
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                <ArrowLeftOutlined
                  className="schedule-back-btn-icon"
                  style={{ fontSize: 12, transition: "transform 0.24s ease" }}
                />
                <span>Quay lại</span>
              </button>
            </div>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: activeCampaign.thumbnailUrl
                  ? "5px 16px 5px 6px"
                  : "7px 18px",
                borderRadius: 999,
                background: T.white,
                border: "1px solid #ECECEE",
                boxShadow: "0 2px 10px rgba(0, 0, 0, 0.035)",
                maxWidth: "100%",
              }}
            >
              {activeCampaign.thumbnailUrl && (
                <img
                  src={activeCampaign.thumbnailUrl}
                  alt={activeCampaign.title}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    objectFit: "cover",
                    flexShrink: 0,
                    border: "1px solid #ECECEE",
                  }}
                />
              )}
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: T.black,
                  letterSpacing: -0.25,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {activeCampaign.title}
              </span>
            </div>

            <div />
          </div>
        ) : (
          /* Mobile: Nút Quay lại tách riêng rõ ràng dễ bấm bằng ngón cái + Tên khóa học gọn bên cạnh */
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: monthList.length > 0 ? 10 : 8,
            }}
          >
            <button
              type="button"
              id="btn-back-to-courses"
              onClick={onBackToCourses}
              className="schedule-back-btn"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                height: 36,
                padding: "0 13px 0 11px",
                borderRadius: 999,
                background: "#F5F5F7",
                border: "1px solid #E5E5EA",
                color: T.black,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                flexShrink: 0,
                transition: "all 0.2s ease",
              }}
            >
              <ArrowLeftOutlined
                className="schedule-back-btn-icon"
                style={{ fontSize: 11.5 }}
              />
              <span>Quay lại</span>
            </button>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                minWidth: 0,
                flex: 1,
                justifyContent: "flex-end",
              }}
            >
              {activeCampaign.thumbnailUrl && (
                <img
                  src={activeCampaign.thumbnailUrl}
                  alt={activeCampaign.title}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    objectFit: "cover",
                    flexShrink: 0,
                    border: "1px solid #ECECEE",
                  }}
                />
              )}
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: T.black,
                  letterSpacing: -0.2,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {activeCampaign.title}
              </span>
            </div>
          </div>
        )}

        {/* Tầng 2: Tháng khai giảng */}
        {monthList.length > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: screens.md ? "center" : "flex-start",
              gap: 4,
              overflowX: "auto",
              borderBottom: `1px solid ${T.gray2}`,
              paddingBottom: 1,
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
        )}
      </div>

      {/* Thanh trạng thái số lượng lớp & Tìm ngày học (Chỉ hiển thị khi đã chọn khóa học) */}
      {!loading && activeCampaign && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            width: "100%",
            marginBottom: 18,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#F5F5F7",
              padding: "5px 12px",
              borderRadius: 8,
              border: "1px solid rgba(0, 0, 0, 0.04)",
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: T.black,
              }}
            >
              {sessionCount}
            </span>
            <span style={{ fontSize: 13, color: T.gray3 }}>lớp học</span>
          </div>

          {activeMonth && (
            <div style={{ flex: screens.md ? "0 1 280px" : 1, minWidth: 200 }}>
              <DatePicker
                key={activeMonth}
                placeholder="Tìm ngày học phù hợp"
                allowClear
                format="DD/MM/YYYY"
                value={filterDate}
                onChange={(val) => onChangeFilterDate(val ?? null)}
                defaultPickerValue={defaultPickerValue}
                disabledDate={disabledDateFilter}
                inputReadOnly={!screens.md}
                style={{
                  width: "100%",
                  borderRadius: 10,
                  border: `1px solid ${filterDate ? T.black : T.gray2}`,
                  fontSize: 13.5,
                  height: 36,
                }}
                id="filter-session-date"
                styles={{ popup: { root: { zIndex: 1100 } } }}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}
