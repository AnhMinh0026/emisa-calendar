import { useEffect, useState, useMemo, useCallback } from "react";
import { Row, Col, Typography, Flex, Spin, Grid } from "antd";
import dayjs from "dayjs";
import api from "../services/api";
import { T } from "../constants";
import { groupPublicSessions, parseMonthKey } from "../utils/formatters";
import ScheduleFilterBar from "../components/schedule/ScheduleFilterBar";
import CourseCardGrid from "../components/schedule/CourseCardGrid";
import CustomerSessionCard from "../components/schedule/CustomerSessionCard";
import ContactModal from "../components/schedule/ContactModal";
import FloatingContactWidget from "../components/schedule/FloatingContactWidget";

const { Title, Text } = Typography;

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
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [filterDate, setFilterDate] = useState(null);
  const [registerSession, setRegisterSession] = useState(null);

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

  const disabledDateFilter = useCallback(
    (current) => {
      if (!current || !parsedActiveMonth) return false;
      return (
        current.month() + 1 !== parsedActiveMonth.month ||
        current.year() !== parsedActiveMonth.year
      );
    },
    [parsedActiveMonth],
  );

  const handleSelectCampaign = useCallback((id) => {
    setSelectedCampaignId(id);
    setSelectedMonth(null);
    setFilterDate(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleBackToCourses = useCallback(() => {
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
      {/* Page Header — Trên Mobile khi đang ở danh sách khóa học sẽ sticky giữ lại tiêu đề Lịch Học */}
      <div
        style={{
          background: isMobile && !activeCampaign ? `${T.white}f5` : T.white,
          backdropFilter: isMobile && !activeCampaign ? "blur(14px)" : undefined,
          WebkitBackdropFilter:
            isMobile && !activeCampaign ? "blur(14px)" : undefined,
          borderBottom:
            isMobile && !activeCampaign ? "none" : `1px solid ${T.gray1}`,
          height: isMobile && !activeCampaign ? 58 : undefined,
          display: isMobile && !activeCampaign ? "flex" : "block",
          alignItems: isMobile && !activeCampaign ? "center" : undefined,
          justifyContent: isMobile && !activeCampaign ? "center" : undefined,
          padding:
            isMobile && !activeCampaign
              ? "0 20px"
              : isMobile
                ? "18px 20px 14px"
                : "44px 24px 32px",
          textAlign: "center",
          position: isMobile && !activeCampaign ? "sticky" : "relative",
          top: isMobile && !activeCampaign ? 0 : undefined,
          zIndex: isMobile && !activeCampaign ? 20 : undefined,
        }}
      >
        <Title
          level={1}
          style={{
            color: T.black,
            margin: 0,
            fontWeight: 700,
            fontSize: isMobile ? 28 : "clamp(32px, 5vw, 48px)",
            letterSpacing: isMobile ? -1 : -1.5,
            lineHeight: 1.15,
            fontFamily: "inherit",
          }}
        >
          Lịch Học
        </Title>
      </div>

      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 20px 64px" }}>
        <ScheduleFilterBar
          activeCampaign={activeCampaign}
          onBackToCourses={handleBackToCourses}
          monthList={monthList}
          activeMonth={activeMonth}
          onSelectMonth={handleSelectMonth}
          loading={loading}
          sessionCount={displaySessions.length}
          filterDate={filterDate}
          onChangeFilterDate={setFilterDate}
          defaultPickerValue={defaultPickerValue}
          disabledDateFilter={disabledDateFilter}
        />

        {/* Nội dung chính */}
        {loading ? (
          <Flex justify="center" style={{ padding: "80px 0" }}>
            <Spin size="large" />
          </Flex>
        ) : !activeCampaign ? (
          /* Khi mới vào trang (hoặc bấm Đổi khóa học): Hiển thị sẵn lưới các thẻ Khóa học kèm Thumbnail để lướt chọn */
          <CourseCardGrid
            campaignList={campaignList}
            grouped={grouped}
            onSelectCampaign={handleSelectCampaign}
          />
        ) : displaySessions.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
            <Text style={{ color: T.gray3, fontSize: 15 }}>
              {filterDate
                ? `Không có lớp học nào vào ngày ${filterDate.format("DD/MM/YYYY")}.`
                : "Tháng này chưa có lớp học nào."}
            </Text>
          </div>
        ) : (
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
