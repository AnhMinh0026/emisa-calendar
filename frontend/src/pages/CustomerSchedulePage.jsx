import {
  useEffect,
  useLayoutEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { Row, Col, Typography, Flex, Spin, Grid, Input, ConfigProvider } from "antd";
import { SearchOutlined, CalendarOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import api from "../services/api";
import { groupPublicSessions, parseMonthKey } from "../utils/formatters";
import PublicNavHeader from "../components/schedule/PublicNavHeader";
import LiquidSilkHeroBg from "../components/schedule/LiquidSilkHeroBg";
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
    colorPrimary: "#59070D",
    colorTextBase: "#59070D",
    colorBgContainer: "#FFFFFF",
    borderRadius: 12,
    fontFamily: '"Be Vietnam Pro", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  },
};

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

  const showHomeHero = !activeCampaign;

  return (
    <ConfigProvider theme={USER_ANTD_THEME}>
      <div className="user-theme">
        {/* Sticky Minimalist Transparent -> Blurred Wine Navbar */}
        <PublicNavHeader
          activeTab="schedule"
          onResetSchedule={handleResetHome}
        />

        {/* Hero Section + 3D Liquid Silk Ribbon + Pill Search (Trang danh sách khóa học) */}
        {showHomeHero && (
          <>
            <section
              className="user-hero"
              style={{
                marginTop: isMobile ? -58 : -66,
                paddingTop: isMobile ? 96 : 118,
                paddingBottom: isMobile ? 54 : 74,
                paddingLeft: isMobile ? 18 : 24,
                paddingRight: isMobile ? 18 : 24,
                minHeight: isMobile ? 330 : 410,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {/* 3D Liquid Silk Ribbons with Mouse Parallax */}
              <LiquidSilkHeroBg />

              {/* Centered Editorial Typography & Pill Search */}
              <div className="user-hero-content">
                <span className="user-hero-eyebrow user-reveal user-reveal-delay-1">
                  EMISA MAKEUP ACADEMY
                </span>

                <h1
                  className="user-hero-title user-reveal user-reveal-delay-2"
                  style={{
                    marginBottom: 50,
                    fontSize: isMobile
                      ? "clamp(48px, 14vw, 64px)"
                      : "clamp(64px, 7.2vw, 94px)",
                  }}
                >
                  LỊCH HỌC
                </h1>

                {/* Pill Search Input */}
                <div
                  className="user-reveal user-reveal-delay-3"
                  style={{
                    maxWidth: isMobile ? 340 : 400,
                    margin: isMobile ? "24px auto 0" : "28px auto 0",
                  }}
                >
                  <Input
                    id="input-search-home-course"
                    allowClear
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                    placeholder="Tìm kiếm tên khóa học"
                    prefix={
                      <SearchOutlined
                        style={{
                          color: "var(--red-main)",
                          fontSize: 15,
                          marginRight: 6,
                        }}
                      />
                    }
                    className="user-hero-search"
                  />
                </div>
              </div>
            </section>

            {/* Full-Width Cream Kinetic Infinite Marquee */}
            <KineticMarquee />
          </>
        )}

        {/* Full-Bleed Blurred Course Banner + Full-Width Sticky Month Bar */}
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

        {/* Main Content Canvas on Seamless Wine Red (#790B13) */}
        <main
          style={{
            position: "relative",
            zIndex: 3,
            maxWidth: 1240,
            margin: "0 auto",
            padding: showHomeHero
              ? isMobile
                ? "34px 16px 28px"
                : "52px 24px 36px"
              : isMobile
                ? "0 16px 32px"
                : "0 24px 40px",
            minHeight: showHomeHero ? "46vh" : "70vh",
          }}
        >
          <ScheduleFilterBar
            activeCampaign={activeCampaign}
            activeMonth={activeMonth}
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
              gap={14}
              style={{ padding: isMobile ? "72px 0" : "104px 0" }}
            >
              <Spin size="large" />
              {switchingCourse && (
                <Text
                  style={{
                    color: "var(--cream-soft)",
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
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "1px solid var(--cream-line)",
                  color: "var(--cream-main)",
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
                  color: "var(--cream-soft)",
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
