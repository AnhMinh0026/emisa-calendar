import { DatePicker, Grid } from "antd";

/**
 * Thanh tiện ích đếm số lượng lớp & bộ lọc chọn ngày học (nằm trong khung 1200px cùng lưới thẻ lớp)
 */
export default function ScheduleFilterBar({
  activeCampaign,
  activeMonth,
  loading,
  sessionCount,
  filterDate,
  onChangeFilterDate,
  defaultPickerValue,
  disabledDateFilter,
}) {
  const screens = Grid.useBreakpoint();

  if (!activeCampaign || loading) {
    return null;
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 12,
        width: "100%",
        marginTop: 22,
        marginBottom: 22,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          height: "var(--ctrl-h)",
          background: "rgba(255, 255, 255, 0.12)",
          padding: "0 14px",
          borderRadius: "var(--ctrl-radius)",
          border: "1px solid var(--cream-line)",
        }}
      >
        <span
          style={{
            fontSize: 13.5,
            fontWeight: 800,
            color: "var(--cream-main)",
          }}
        >
          {sessionCount}
        </span>
        <span style={{ fontSize: 13, color: "var(--cream-soft)" }}>
          lớp học
        </span>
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
            className="user-datepicker"
            style={{ width: "100%" }}
            id="filter-session-date"
            classNames={{ popup: { root: "user-theme-datepicker-popup" } }}
            styles={{ popup: { root: { zIndex: 1100 } } }}
          />
        </div>
      )}
    </div>
  );
}
