import { useEffect, useLayoutEffect, useState, useMemo, useCallback, useRef } from "react";
import { Row, Col, Typography, Flex, Spin, Grid } from "antd";
import dayjs from "dayjs";
import api from "../services/api";
import { T } from "../constants";
import { groupPublicSessions, parseMonthKey } from "../utils/formatters";
import PublicNavHeader from "../components/schedule/PublicNavHeader";
import ScheduleFilterBar from "../components/schedule/ScheduleFilterBar";
import CourseCardGrid from "../components/schedule/CourseCardGrid";
import CustomerSessionCard from "../components/schedule/CustomerSessionCard";
import ContactModal from "../components/schedule/ContactModal";
import FloatingContactWidget from "../components/schedule/FloatingContactWidget";

const { Text } = Typography;

export default function CustomerSchedulePage() {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  // Khởi tạo từ cache (SWR) nếu đã có dữ liệu trước đó giúp hiển thị tức thì 0ms
  const [sessions, setSessions] = useState(
    () => api.getCached("/sessions?isPublic=true")?.data ?? [],
  );
  const [publicCampaigns, setPublicCampaigns] = useState(
    () => api.getCached("/campaigns?isPublic=true")?.data ?? [],
  );
  const [contactLinks, setContactLinks] = useState(
    () => api.getCached("/settings/contact_links")?.data?.value ?? null,
  );
  const [loading, setLoading] = useState(
    () =>
      !api.getCached("/sessions?isPublic=true") &&
      !api.getCached("/campaigns?isPublic=true"),
  );

  // Khi mới vào web: selectedCampaignId = null để hiển thị sẵn danh sách khóa học kèm thumbnail
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  const [courseSearch, setCourseSearch] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [filterDate, setFilterDate] = useState(null);
  const [registerSession, setRegisterSession] = useState(null);
  const [switchingCourse, setSwitchingCourse] = useState(false);
  const switchTimerRef = useRef(null);
  const savedHomeScrollRef = useRef(0);
  const shouldRestoreScrollRef = useRef(false);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    };
  }, []);

  // ── Gọi song song (Parallel Fetch) + SWR Cache ─────────────────────────────
  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.fetchCached("/sessions?isPublic=true"),
      api.fetchCached("/campaigns?isPublic=true").catch(() => ({ data: [] })),
      api
        .fetchCached("/settings/contact_links")
        .catch(() => ({ data: { value: {} } })),
    ])
      .then(([sessionsRes, campaignsRes, settingsRes]) => {
        if (ignore) return;
        setSessions(sessionsRes?.data ?? []);
        setPublicCampaigns(campaignsRes?.data ?? []);
        setContactLinks(settingsRes?.data?.value ?? {});
      })
      .catch(() => {
        // Giữ nguyên dữ liệu hiện có nếu mạng chập chờn
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // ── Nhóm dữ liệu theo Khóa học & Tháng ─────────────────────────────────────
  const grouped = useMemo(() => {
    const baseGroups = groupPublicSessions(sessions);
    // Đảm bảo khóa học mới tạo (dù chưa có lớp học nào) vẫn hiện thẻ ngoài trang chủ
    publicCampaigns.forEach((c) => {
      if (!c || c.isHidden || !c._id) return;
      if (!baseGroups[c._id]) {
        baseGroups[c._id] = { campaign: c, months: {} };
      } else {
        baseGroups[c._id].campaign = {
          ...baseGroups[c._id].campaign,
          ...c,
        };
      }
    });
    return baseGroups;
  }, [sessions, publicCampaigns]);

  const campaignList = useMemo(() => {
    if (publicCampaigns.length > 0) {
      const visiblePublic = publicCampaigns.filter((c) => c && !c.isHidden);
      const seen = new Set(visiblePublic.map((c) => c._id));
      const extras = Object.values(grouped)
        .map((g) => g.campaign)
        .filter((c) => c && !seen.has(c._id));
      return [...visiblePublic, ...extras];
    }
    return Object.values(grouped).map((g) => g.campaign);
  }, [publicCampaigns, grouped]);

  const activeCampaignId = useMemo(() => {
    if (selectedCampaignId && grouped[selectedCampaignId])
      return selectedCampaignId;
    return null;
  }, [selectedCampaignId, grouped]);

  const activeCampaign = useMemo(
    () => (activeCampaignId ? grouped[activeCampaignId]?.campaign : null),
    [activeCampaignId, grouped],
  );

  const monthList = useMemo(() => {
    if (!activeCampaignId || !grouped[activeCampaignId]) return [];
    const sessionMonths = Object.keys(grouped[activeCampaignId].months);
    if (sessionMonths.length > 0) {
      return sessionMonths.sort((a, b) => {
        const [mA, yA] = String(a).split("/").map(Number);
        const [mB, yB] = String(b).split("/").map(Number);
        return yA !== yB ? yA - yB : mA - mB;
      });
    }
    return [...(grouped[activeCampaignId].campaign?.months ?? [])].sort(
      (a, b) => {
        const [mA, yA] = String(a).split("/").map(Number);
        const [mB, yB] = String(b).split("/").map(Number);
        return yA !== yB ? yA - yB : mA - mB;
      },
    );
  }, [grouped, activeCampaignId]);

  const activeMonth = useMemo(() => {
    if (selectedMonth && monthList.includes(selectedMonth))
      return selectedMonth;
    return monthList[0] ?? null;
  }, [selectedMonth, monthList]);

  // ── Lọc danh sách lớp hiển thị ─────────────────────────────────────────────
  const displaySessions = useMemo(() => {
    if (!activeCampaignId || !activeMonth) return [];
    const m = grouped[activeCampaignId]?.months[activeMonth] ?? [];
    let result = [...m].sort((a, b) => a.classCode.localeCompare(b.classCode));

    if (filterDate) {
      const targetStr = filterDate.format("YYYY-MM-DD");
      result = result.filter((s) =>
        (s.studyDates ?? []).some(
          (d) => dayjs(d).format("YYYY-MM-DD") === targetStr,
        ),
      );
    }
    return result;
  }, [grouped, activeCampaignId, activeMonth, filterDate]);

  // ── Cấu hình DatePicker theo tháng đang chọn ──────────────────────────────
  const parsedActiveMonth = useMemo(
    () => parseMonthKey(activeMonth),
    [activeMonth],
  );

  const defaultPickerValue = useMemo(() => {
    if (!parsedActiveMonth) return dayjs();
    return dayjs()
      .year(parsedActiveMonth.year)
      .month(parsedActiveMonth.month - 1)
      .date(1)
      .startOf("day");
  }, [parsedActiveMonth]);

  const activeMonthSessionDates = useMemo(() => {
    const dateSet = new Set();
    if (!activeCampaignId || !activeMonth) return dateSet;
    const list = grouped[activeCampaignId]?.months[activeMonth] ?? [];
    list.forEach((s) => {
      (s.studyDates ?? []).forEach((d) => {
        if (d) dateSet.add(dayjs(d).format("YYYY-MM-DD"));
      });
    });
    return dateSet;
  }, [grouped, activeCampaignId, activeMonth]);

  const disabledDateFilter = useCallback(
    (current) => {
      if (!current || !parsedActiveMonth) return false;
      const inActiveMonth =
        current.month() + 1 === parsedActiveMonth.month &&
        current.year() === parsedActiveMonth.year;
      if (inActiveMonth) return false;
      return !activeMonthSessionDates.has(current.format("YYYY-MM-DD"));
    },
    [parsedActiveMonth, activeMonthSessionDates],
  );

  const scrollToInstant = useCallback((top = 0) => {
    try {
      window.scrollTo({ top, left: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, top);
    }
  }, []);

  // Khôi phục chính xác vị trí cuộn cũ của danh sách khóa học TRƯỚC KHI trình duyệt vẽ khung hình (không chớp giật)
  useLayoutEffect(() => {
    if (!activeCampaign && !loading && !switchingCourse && shouldRestoreScrollRef.current) {
      shouldRestoreScrollRef.current = false;
      const targetY = savedHomeScrollRef.current || 0;
      scrollToInstant(targetY);
    }
  }, [activeCampaign, loading, switchingCourse, scrollToInstant]);

  const handleSelectCampaign = useCallback(
    (id) => {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
      // Lưu lại vị trí đang lướt trên danh sách khóa học trước khi mở trang lịch
      savedHomeScrollRef.current =
        window.scrollY || document.documentElement.scrollTop || 0;
      shouldRestoreScrollRef.current = false;

      // Đưa viewport về đầu trang ngay lập tức (không giật kéo ngược từ cuối trang trên Mobile)
      scrollToInstant(0);
      setSwitchingCourse(true);
      setSelectedCampaignId(id);
      setSelectedMonth(null);
      setFilterDate(null);

      // Giữ nhịp loading nhẹ để trang ổn định ở đầu rồi hiện lịch học mượt mà từ trên xuống
      switchTimerRef.current = setTimeout(() => {
        setSwitchingCourse(false);
      }, 280);
    },
    [scrollToInstant],
  );

  const handleBackToCourses = useCallback(() => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    shouldRestoreScrollRef.current = true;
    setSwitchingCourse(false);
    setSelectedCampaignId(null);
    setSelectedMonth(null);
    setFilterDate(null);
  }, []);

  const handleSelectMonth = useCallback((mk) => {
    setSelectedMonth(mk);
    setFilterDate(null);
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: T.white,
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif',
      }}
    >
      {/* Page Header kèm chuyển trang Lịch học / Feedback */}
      <PublicNavHeader
        title="Lịch Học"
        activeTab="schedule"
      />

      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 20px 64px" }}>
        <ScheduleFilterBar
          activeCampaign={activeCampaign}
          onBackToCourses={handleBackToCourses}
          monthList={monthList}
          activeMonth={activeMonth}
          onSelectMonth={handleSelectMonth}
          loading={loading || switchingCourse}
          sessionCount={displaySessions.length}
          filterDate={filterDate}
          onChangeFilterDate={setFilterDate}
          defaultPickerValue={defaultPickerValue}
          disabledDateFilter={disabledDateFilter}
        />

        {/* Nội dung chính */}
        {loading || switchingCourse ? (
          <Flex
            vertical
            align="center"
            justify="center"
            gap={12}
            style={{ padding: isMobile ? "72px 0" : "96px 0" }}
          >
            <Spin size="large" />
            {switchingCourse && (
              <Text style={{ color: T.gray3, fontSize: 13.5, fontWeight: 500 }}>
                Đang tải lịch học...
              </Text>
            )}
          </Flex>
        ) : !activeCampaign ? (
          /* Khi mới vào trang (hoặc bấm Quay lại): Hiển thị sẵn lưới các thẻ Khóa học kèm Thumbnail để lướt chọn */
          <div>
            <CourseCardGrid
              campaignList={campaignList}
              grouped={grouped}
              searchQuery={courseSearch}
              onSearchChange={setCourseSearch}
              onSelectCampaign={handleSelectCampaign}
            />
          </div>
        ) : displaySessions.length === 0 ? (
          <div
            className="schedule-view-enter"
            style={{ textAlign: "center", padding: "80px 0" }}
          >
            <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
            <Text style={{ color: T.gray3, fontSize: 15 }}>
              {filterDate
                ? `Không có lớp học nào vào ngày ${filterDate.format("DD/MM/YYYY")}.`
                : "Tháng này chưa có lớp học nào."}
            </Text>
          </div>
        ) : (
          <div
            key={`${activeCampaignId}-${activeMonth}`}
            className="schedule-view-enter"
          >
            <Row
              gutter={[
                { xs: 14, sm: 16, md: 18, lg: 20 },
                { xs: 14, sm: 16, md: 18, lg: 20 },
              ]}
            >
              {displaySessions.map((session) => (
                <Col key={session._id} xs={24} sm={24} md={12} lg={8} xl={8}>
                  <CustomerSessionCard
                    session={session}
                    onRegister={setRegisterSession}
                  />
                </Col>
              ))}
            </Row>
          </div>
        )}
      </div>

      {/* Modal liên hệ đăng ký */}
      <ContactModal
        open={!!registerSession}
        session={registerSession}
        contactLinks={contactLinks}
        onClose={() => setRegisterSession(null)}
      />

      {/* Nút tròn nổi Thông tin liên hệ & Địa chỉ Studio */}
      <FloatingContactWidget contactLinks={contactLinks} />
    </div>
  );
}
