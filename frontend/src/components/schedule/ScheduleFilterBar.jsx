import { Col, DatePicker, Grid, Row } from "antd";

const SESSION_GRID_GUTTER = [
  { xs: 18, sm: 20, md: 24, lg: 28, xl: 30, xxl: 34 },
  0,
];

/**
 * Bộ lọc chọn ngày học nằm thẳng hàng & khớp chính xác chiều rộng với 1 thẻ lớp học phía dưới
 */
export default function ScheduleFilterBar({
  activeCampaign,
  activeMonth,
  loading,
  filterDate,
  onChangeFilterDate,
  defaultPickerValue,
  disabledDateFilter,
}) {
  const screens = Grid.useBreakpoint();

  if (!activeCampaign || loading || !activeMonth) {
    return null;
  }

  return (
    <div
      style={{
        width: "100%",
        marginTop: 22,
        marginBottom: 22,
      }}
    >
      <Row gutter={SESSION_GRID_GUTTER} justify="end">
        <Col xs={24} sm={24} md={12} lg={8} xl={8}>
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
        </Col>
      </Row>
    </div>
  );
}
