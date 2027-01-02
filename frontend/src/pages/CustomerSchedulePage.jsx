import {
  useEffect,
  useLayoutEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { useLocation } from "react-router-dom";
import { Row, Col, Typography, Flex, Spin, Grid, ConfigProvider, Input } from "antd";
import { CalendarOutlined, SearchOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import api from "../services/api";
import { groupPublicSessions, parseMonthKey } from "../utils/formatters";
import PublicNavHeader from "../components/schedule/PublicNavHeader";
import EditorialHeroBanner from "../components/schedule/EditorialHeroBanner";
import KineticMarquee from "../components/schedule/KineticMarquee";
import CourseDetailBanner from "../components/schedule/CourseDetailBanner";
import ScheduleMonthBar from "../components/schedule/ScheduleMonthBar";
import ScheduleFilterBar from "../components/schedule/ScheduleFilterBar";
import CourseCardGrid from "../components/schedule/CourseCardGrid";
import CustomerSessionCard from "../components/schedule/CustomerSessionCard";
import ContactModal from "../components/schedule/ContactModal";
import FloatingContactWidget from "../components/schedule/FloatingContactWidget";
import UserFooter from "../components/schedule/UserFooter";
import "../styles/userTheme.css";

const { Text } = Typography;

const USER_ANTD_THEME = {
  token: {
    colorPrimary: "#111217",
    colorTextBase: "#111217",
    colorBgContainer: "#FFFFFF",
    borderRadius: 12,
    fontFamily: '"Be Vietnam Pro", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  },
};

export default function CustomerSchedulePage() {
  const location = useLocation();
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

  // Khi mới vào web: selectedCampaignId = null (hoặc nhận từ trang Chi tiết khóa nếu bấm "Xem lịch học")
  const [selectedCampaignId, setSelectedCampaignId] = useState(
    () => location.state?.selectedCampaignId ?? null,
  );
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

  useLayoutEffect(() => {
    if (
      !activeCampaign &&
      !loading &&
      !switchingCourse &&
      shouldRestoreScrollRef.current
    ) {
      shouldRestoreScrollRef.current = false;
      const targetY = savedHomeScrollRef.current || 0;
      scrollToInstant(targetY);
    }
  }, [activeCampaign, loading, switchingCourse, scrollToInstant]);

  const handleSelectCampaign = useCallback(
    (id) => {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
      savedHomeScrollRef.current =
        window.scrollY || document.documentElement.scrollTop || 0;
      shouldRestoreScrollRef.current = false;

      scrollToInstant(0);
      setSwitchingCourse(true);
      setSelectedCampaignId(id);
      setSelectedMonth(null);
      setFilterDate(null);

      switchTimerRef.current = setTimeout(() => {
        setSwitchingCourse(false);
      }, 240);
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

  const handleResetHome = useCallback(() => {
    if (activeCampaign) {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
      shouldRestoreScrollRef.current = false;
      setSwitchingCourse(false);
      setSelectedCampaignId(null);
      setSelectedMonth(null);
      setFilterDate(null);
      scrollToInstant(0);
    } else {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      } catch {
        window.scrollTo(0, 0);
      }
    }
  }, [activeCampaign, scrollToInstant]);

  const handleSelectMonth = useCallback((mk) => {
    setSelectedMonth(mk);
    setFilterDate(null);
  }, []);

  const handleScrollToCourses = useCallback(() => {
    const target = document.getElementById("course-grid-section");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const showHomeHero = !activeCampaign;

  return (
    <ConfigProvider theme={USER_ANTD_THEME}>
      <div className="user-theme">
        {/* Sticky Minimalist Editorial Navbar */}
        <PublicNavHeader
          activeTab="schedule"
          onResetSchedule={handleResetHome}
          isDarkHero={!showHomeHero}
        />

        {/* Editorial Monochrome Hero Banner + Charcoal Marquee */}
        {showHomeHero && (
          <>
            <EditorialHeroBanner
              courseSearch={courseSearch}
              onSearchChange={setCourseSearch}
              onScrollToCourses={handleScrollToCourses}
            />

            <KineticMarquee />
          </>
        )}

        {/* Course Detail Banner + Sticky Month Bar */}
        {!showHomeHero && (
          <>
            <CourseDetailBanner
              campaign={activeCampaign}
              onBackToCourses={handleBackToCourses}
            />
            <ScheduleMonthBar
              activeCampaign={activeCampaign}
              monthList={monthList}
              activeMonth={activeMonth}
              onSelectMonth={handleSelectMonth}
            />
          </>
        )}

        {/* Main Content Canvas on Soft Ice Grey (#EEF2F6) */}
        <main
          id="course-grid-section"
          className={`user-main-canvas ${showHomeHero ? "is-home" : "is-detail"}`}
          style={{
            position: "relative",
            zIndex: 3,
            maxWidth: "var(--user-container, 1240px)",
            margin: "0 auto",
            scrollMarginTop: "calc(var(--user-nav-h, 74px) + 6px)",
            padding: showHomeHero
              ? isMobile
                ? "18px 16px 36px"
                : "56px 24px 48px"
              : isMobile
                ? "0 16px 36px"
                : "0 24px 48px",
            minHeight: showHomeHero ? "46vh" : "70vh",
          }}
        >
          {showHomeHero && isMobile && (
            <div className="user-mobile-courses-bar">
              <div className="user-mobile-courses-head">
                <h2 className="user-mobile-courses-title">Khóa học hiện có</h2>
                {!loading && campaignList.length > 0 && (
                  <span className="user-mobile-courses-count">
                    {campaignList.length} khóa học
                  </span>
                )}
              </div>
              <Input
                id="input-search-home-course-mobile"
                allowClear
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Tìm kiếm tên khóa học"
                prefix={
                  <SearchOutlined
                    style={{
                      color: "rgba(17, 18, 23, 0.54)",
                      fontSize: 14,
                      marginRight: 6,
                    }}
                  />
                }
                className="user-hero-search"
              />
            </div>
          )}

          <ScheduleFilterBar
            activeCampaign={activeCampaign}
            activeMonth={activeMonth}
            loading={loading || switchingCourse}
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
              gap={14}
              style={{ padding: isMobile ? "72px 0" : "104px 0" }}
            >
              <Spin size="large" />
              {switchingCourse && (
                <Text
                  style={{
                    color: "var(--ink-muted)",
                    fontSize: 13.5,
                    fontWeight: 500,
                    fontFamily: "var(--font-body)",
                  }}
                >
                  Đang tải lịch học...
                </Text>
              )}
            </Flex>
          ) : !activeCampaign ? (
            <CourseCardGrid
              campaignList={campaignList}
              grouped={grouped}
              searchQuery={courseSearch}
              onSelectCampaign={handleSelectCampaign}
            />
          ) : displaySessions.length === 0 ? (
            <div
              className="user-reveal"
              style={{ textAlign: "center", padding: "84px 16px" }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background: "var(--white-pure)",
                  border: "1px solid var(--ink-line)",
                  color: "var(--ink-main)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  marginBottom: 14,
                }}
              >
                <CalendarOutlined />
              </div>
              <Text
                style={{
                  color: "var(--ink-soft)",
                  fontSize: 15,
                  display: "block",
                  fontFamily: "var(--font-body)",
                }}
              >
                {filterDate
                  ? `Không có lớp học nào vào ngày ${filterDate.format("DD/MM/YYYY")}.`
                  : "Tháng này chưa có lớp học nào."}
              </Text>
            </div>
          ) : (
            <div key={`${activeCampaignId}-${activeMonth}`}>
              <Row
                gutter={[
                  { xs: 18, sm: 20, md: 24, lg: 28, xl: 30, xxl: 34 },
                  { xs: 18, sm: 20, md: 24, lg: 28, xl: 30, xxl: 34 },
                ]}
              >
                {displaySessions.map((session, idx) => (
                  <Col key={session._id} xs={24} sm={24} md={12} lg={8} xl={8}>
                    <div
                      className="user-card-stagger"
                      style={{
                        height: "100%",
                        animationDelay: `${Math.min(idx, 9) * 60}ms`,
                      }}
                    >
                      <CustomerSessionCard
                        session={session}
                        onRegister={setRegisterSession}
                      />
                    </div>
                  </Col>
                ))}
              </Row>
            </div>
          )}
        </main>

        {/* Luxury Footer với thông tin liên hệ & địa chỉ Studio */}
        <UserFooter contactLinks={contactLinks} />

        {/* Modal liên hệ đăng ký (Đồng bộ 100% Duotone) */}
        <ContactModal
          open={!!registerSession}
          session={registerSession}
          contactLinks={contactLinks}
          onClose={() => setRegisterSession(null)}
        />

        {/* Nút tròn nổi Hỗ trợ & Địa chỉ Studio (Magnetic FAB #FFF0DC / #790B13) */}
        <FloatingContactWidget contactLinks={contactLinks} />
      </div>
    </ConfigProvider>
  );
}
