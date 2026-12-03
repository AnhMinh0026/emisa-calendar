import { useEffect, useState, useCallback, useMemo } from 'react';
import { Row, Col, Select, Button, Typography, Grid, Spin, App, Flex } from 'antd';
import {
  ReloadOutlined,
  BookOutlined,
  FireOutlined,
  PictureOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import api from '../services/api';
import { parseMonthKey, getSessionFlatLessons } from '../utils/formatters';
import DashboardKpiRow from '../components/dashboard/DashboardKpiRow';
import MonthlyRevenueChart from '../components/dashboard/MonthlyRevenueChart';
import CourseBreakdownCard from '../components/dashboard/CourseBreakdownCard';
import DashboardActionPanels from '../components/dashboard/DashboardActionPanels';

const { Title, Text } = Typography;

/**
 * So sánh chuỗi tháng 'MM/YYYY' theo đúng thứ tự thời gian tăng dần
 */
function compareMonthKeys(a, b) {
  const pa = parseMonthKey(a);
  const pb = parseMonthKey(b);
  if (!pa || !pb) return String(a).localeCompare(String(b));
  return pa.year !== pb.year ? pa.year - pb.year : pa.month - pb.month;
}

export default function DashboardPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;

  // Khởi tạo tức thì từ SWR Cache giúp chuyển tab Admin mượt 0ms
  const [campaigns, setCampaigns] = useState(
    () => api.getCached('/campaigns')?.data ?? [],
  );
  const [sessions, setSessions] = useState(
    () => api.getCached('/sessions')?.data ?? [],
  );
  const [students, setStudents] = useState(
    () => api.getCached('/students')?.data ?? [],
  );
  const [feedbacks, setFeedbacks] = useState(
    () => api.getCached('/feedbacks')?.data ?? [],
  );
  const [loading, setLoading] = useState(
    () =>
      !api.getCached('/campaigns') &&
      !api.getCached('/sessions') &&
      !api.getCached('/students'),
  );
  const [refreshing, setRefreshing] = useState(false);

  // Bộ lọc nhanh theo Tháng và Khóa học
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);

  const loadAll = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      try {
        const [campRes, sessRes, stuRes, fbRes] = await Promise.all([
          api.fetchCached('/campaigns', { force: forceRefresh }).catch(() => null),
          api.fetchCached('/sessions', { force: forceRefresh }).catch(() => null),
          api.fetchCached('/students', { force: forceRefresh }).catch(() => null),
          api.fetchCached('/feedbacks', { force: forceRefresh }).catch(() => null),
        ]);
        if (campRes?.data) setCampaigns(campRes.data);
        if (sessRes?.data) setSessions(sessRes.data);
        if (stuRes?.data) setStudents(stuRes.data);
        if (fbRes?.data) setFeedbacks(fbRes.data);
      } catch (err) {
        message.error(
          err.response?.data?.message ||
            err.message ||
            'Không thể tải dữ liệu tổng quan.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [message],
  );

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.fetchCached('/campaigns').catch(() => null),
      api.fetchCached('/sessions').catch(() => null),
      api.fetchCached('/students').catch(() => null),
      api.fetchCached('/feedbacks').catch(() => null),
    ])
      .then(([campRes, sessRes, stuRes, fbRes]) => {
        if (ignore) return;
        if (campRes?.data) setCampaigns(campRes.data);
        if (sessRes?.data) setSessions(sessRes.data);
        if (stuRes?.data) setStudents(stuRes.data);
        if (fbRes?.data) setFeedbacks(fbRes.data);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  // ── Danh sách tùy chọn cho bộ lọc ──────────────────────────────────────────
  const monthOptions = useMemo(() => {
    const set = new Set();
    campaigns.forEach((c) => (c.months || []).forEach((m) => set.add(m)));
    sessions.forEach((s) => {
      if (s.campaignMonth) set.add(s.campaignMonth);
    });
    return [...set]
      .sort(compareMonthKeys)
      .reverse()
      .map((m) => ({ label: `Tháng ${m}`, value: m }));
  }, [campaigns, sessions]);

  const campaignOptions = useMemo(
    () =>
      campaigns.map((c) => ({
        label: c.title,
        value: c._id,
      })),
    [campaigns],
  );

  // ── Lọc dữ liệu theo Tháng & Khóa học đang chọn ────────────────────────────
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (selectedMonth && s.campaignMonth !== selectedMonth) return false;
      const cid = s.campaignId?._id || s.campaignId;
      if (selectedCampaignId && String(cid) !== String(selectedCampaignId)) {
        return false;
      }
      return true;
    });
  }, [sessions, selectedMonth, selectedCampaignId]);

  const filteredStudents = useMemo(() => {
    return students.filter((st) => {
      if (selectedMonth && st.campaignMonth !== selectedMonth) return false;
      if (
        selectedCampaignId &&
        String(st.campaignId) !== String(selectedCampaignId)
      ) {
        return false;
      }
      return true;
    });
  }, [students, selectedMonth, selectedCampaignId]);

  // ── 1. Chỉ số KPI tổng hợp ─────────────────────────────────────────────────
  const summary = useMemo(() => {
    let totalCollected = 0;
    let totalRemaining = 0;
    let fullyPaidCount = 0;
    let unpaidCount = 0;

    filteredStudents.forEach((st) => {
      const deposit = Number(st.depositAmount) || 0;
      const remaining = st.isFullyPaid ? 0 : Number(st.remainingAmount) || 0;
      totalCollected += deposit;
      totalRemaining += remaining;
      if (st.isFullyPaid || remaining === 0) {
        fullyPaidCount += 1;
      } else {
        unpaidCount += 1;
      }
    });

    const totalExpected = totalCollected + totalRemaining;
    const collectionRate =
      totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

    let totalBooked = 0;
    let totalCapacity = 0;
    let openSessionsCount = 0;
    let fullSessionsCount = 0;

    filteredSessions.forEach((s) => {
      totalBooked += Number(s.currentBooked) || 0;
      totalCapacity += Number(s.maxCapacity) || 0;
      if (s.status === 'open') openSessionsCount += 1;
      if (s.status === 'full') fullSessionsCount += 1;
    });

    const fillRate =
      totalCapacity > 0 ? Math.round((totalBooked / totalCapacity) * 100) : 0;

    return {
      totalCollected,
      totalRemaining,
      totalExpected,
      collectionRate,
      totalStudents: filteredStudents.length,
      fullyPaidCount,
      unpaidCount,
      totalBooked,
      totalCapacity,
      fillRate,
      openSessionsCount,
      fullSessionsCount,
    };
  }, [filteredStudents, filteredSessions]);

  // ── 2. Dữ liệu biểu đồ cột theo Tháng (luôn lọc theo Khóa học, bỏ lọc Tháng để thấy xu hướng) ──
  const monthlyChartData = useMemo(() => {
    const map = {};
    const ensure = (m) => {
      if (!map[m]) {
        map[m] = {
          month: m,
          collected: 0,
          remaining: 0,
          students: 0,
          sessions: 0,
          booked: 0,
          capacity: 0,
        };
      }
      return map[m];
    };

    sessions.forEach((s) => {
      if (!s.campaignMonth) return;
      const cid = s.campaignId?._id || s.campaignId;
      if (selectedCampaignId && String(cid) !== String(selectedCampaignId)) return;
      const bucket = ensure(s.campaignMonth);
      bucket.sessions += 1;
      bucket.booked += Number(s.currentBooked) || 0;
      bucket.capacity += Number(s.maxCapacity) || 0;
    });

    students.forEach((st) => {
      if (!st.campaignMonth) return;
      if (
        selectedCampaignId &&
        String(st.campaignId) !== String(selectedCampaignId)
      ) {
        return;
      }
      const bucket = ensure(st.campaignMonth);
      bucket.students += 1;
      bucket.collected += Number(st.depositAmount) || 0;
      bucket.remaining += st.isFullyPaid ? 0 : Number(st.remainingAmount) || 0;
    });

    return Object.values(map)
      .map((item) => ({
        ...item,
        fillRate:
          item.capacity > 0 ? Math.round((item.booked / item.capacity) * 100) : 0,
      }))
      .sort((a, b) => compareMonthKeys(a.month, b.month));
  }, [sessions, students, selectedCampaignId]);

  // ── 3. Phân bổ hiệu suất theo từng Khóa học ────────────────────────────────
  const courseStats = useMemo(() => {
    const map = {};
    campaigns.forEach((c) => {
      if (selectedCampaignId && String(c._id) !== String(selectedCampaignId)) return;
      map[String(c._id)] = {
        id: String(c._id),
        title: c.title,
        students: 0,
        sessions: 0,
        booked: 0,
        capacity: 0,
        collected: 0,
      };
    });

    filteredSessions.forEach((s) => {
      const cid = String(s.campaignId?._id || s.campaignId || '');
      if (!cid) return;
      if (!map[cid]) {
        map[cid] = {
          id: cid,
          title: s.campaignId?.title || 'Khóa học khác',
          students: 0,
          sessions: 0,
          booked: 0,
          capacity: 0,
          collected: 0,
        };
      }
      map[cid].sessions += 1;
      map[cid].booked += Number(s.currentBooked) || 0;
      map[cid].capacity += Number(s.maxCapacity) || 0;
    });

    filteredStudents.forEach((st) => {
      const cid = String(st.campaignId || '');
      if (!cid) return;
      if (!map[cid]) {
        map[cid] = {
          id: cid,
          title: st.campaignTitle || 'Khóa học khác',
          students: 0,
          sessions: 0,
          booked: 0,
          capacity: 0,
          collected: 0,
        };
      }
      map[cid].students += 1;
      map[cid].collected += Number(st.depositAmount) || 0;
    });

    return Object.values(map)
      .map((item) => ({
        ...item,
        fillRate:
          item.capacity > 0 ? Math.round((item.booked / item.capacity) * 100) : 0,
      }))
      .sort((a, b) => b.students - a.students || b.collected - a.collected);
  }, [campaigns, filteredSessions, filteredStudents, selectedCampaignId]);

  // ── 4. Lớp học sắp diễn ra (ưu tiên có buổi học từ hôm nay trở đi) ─────────
  const upcomingSessions = useMemo(() => {
    const todayStart = dayjs().startOf('day').valueOf();

    const mapped = filteredSessions
      .filter((s) => s.status !== 'closed')
      .map((s) => {
        const lessons = getSessionFlatLessons(s);
        const upcomingLesson =
          lessons.find((l) => dayjs(l.date).startOf('day').valueOf() >= todayStart) ||
          null;
        return {
          _id: s._id,
          classCode: s.classCode,
          campaignTitle: s.campaignId?.title || '—',
          status: s.status,
          currentBooked: Number(s.currentBooked) || 0,
          maxCapacity: Number(s.maxCapacity) || 0,
          nextDate: upcomingLesson?.date || lessons[0]?.date || null,
          nextTimeSlot: upcomingLesson?.timeSlot || s.timeSlot,
          isUpcoming: Boolean(upcomingLesson),
          sortTime: upcomingLesson
            ? new Date(upcomingLesson.date).getTime()
            : Number.MAX_SAFE_INTEGER,
        };
      });

    return mapped
      .filter((item) => item.isUpcoming)
      .sort((a, b) => a.sortTime - b.sortTime)
      .slice(0, 5);
  }, [filteredSessions]);

  // ── 5. Học viên còn nợ học phí & Mới đăng ký ──────────────────────────────
  const unpaidStudents = useMemo(() => {
    return filteredStudents
      .filter((st) => !st.isFullyPaid && Number(st.remainingAmount) > 0)
      .sort(
        (a, b) =>
          (Number(b.remainingAmount) || 0) - (Number(a.remainingAmount) || 0),
      );
  }, [filteredStudents]);

  const recentStudents = useMemo(() => {
    return [...filteredStudents]
      .sort((a, b) => new Date(b.bookedAt || 0) - new Date(a.bookedAt || 0))
      .slice(0, 5);
  }, [filteredStudents]);

  // ── 6. Thống kê nhanh toàn hệ thống (Footer strip) ─────────────────────────
  const systemStats = useMemo(() => {
    const visibleCampaigns = campaigns.filter((c) => !c.isHidden).length;
    const hotCampaigns = campaigns.filter((c) => c.isHot && !c.isHidden).length;
    const visibleFeedbacks = feedbacks.filter((f) => !f.isHidden).length;
    return {
      totalCampaigns: campaigns.length,
      visibleCampaigns,
      hotCampaigns,
      totalSessions: filteredSessions.length,
      totalFeedbacks: feedbacks.length,
      visibleFeedbacks,
    };
  }, [campaigns, feedbacks, filteredSessions.length]);

  const hasActiveFilter = Boolean(selectedMonth || selectedCampaignId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 16 : 20 }}>
      {/* ── Header & Bộ lọc Tháng / Khóa học ── */}
      <div
        style={{
          display: 'flex',
          alignItems: isMobile ? 'stretch' : 'center',
          justifyContent: 'space-between',
          flexDirection: isMobile ? 'column' : 'row',
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Title
              level={4}
              style={{
                margin: 0,
                fontSize: isMobile ? 19 : 21,
                fontWeight: 700,
                color: '#0F172A',
                letterSpacing: -0.35,
              }}
            >
              Tổng quan hệ thống
            </Title>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: '#475569',
                background: '#F1F5F9',
                padding: '2px 10px',
                borderRadius: 999,
              }}
            >
              {selectedMonth ? `Tháng ${selectedMonth}` : 'Tất cả thời gian'}
            </span>
          </div>
          <Text style={{ fontSize: 13, color: '#64748B', display: 'block', marginTop: 2 }}>
            Theo dõi nhanh doanh thu, tỉ lệ lấp đầy lớp học và tiến độ học phí
          </Text>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <Select
            allowClear
            placeholder="Tất cả tháng"
            value={selectedMonth}
            onChange={(v) => setSelectedMonth(v ?? null)}
            options={monthOptions}
            style={{ width: isMobile ? 'calc(50% - 22px)' : 148 }}
          />
          <Select
            allowClear
            placeholder="Tất cả khóa học"
            value={selectedCampaignId}
            onChange={(v) => setSelectedCampaignId(v ?? null)}
            options={campaignOptions}
            style={{ width: isMobile ? 'calc(50% - 22px)' : 210 }}
          />
          {hasActiveFilter && !isMobile && (
            <Button
              size="middle"
              onClick={() => {
                setSelectedMonth(null);
                setSelectedCampaignId(null);
              }}
              style={{ borderRadius: 8, color: '#64748B' }}
            >
              Xóa lọc
            </Button>
          )}
          <Button
            icon={<ReloadOutlined spin={refreshing} />}
            onClick={() => loadAll(true)}
            title="Làm mới dữ liệu"
            style={{ borderRadius: 8 }}
          />
        </div>
      </div>

      {loading ? (
        <Flex justify="center" align="center" style={{ minHeight: 320 }}>
          <Spin size="large" />
        </Flex>
      ) : (
        <>
          {/* ── Hàng 1: 4 Thẻ KPI chính kèm Sparkline xu hướng ── */}
          <DashboardKpiRow
            summary={summary}
            monthlyTrend={monthlyChartData}
            onNavigate={navigate}
          />

          {/* ── Hàng 2: Biểu đồ Doanh thu/Học viên theo Tháng + Phân bổ Khóa học ── */}
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={15}>
              <MonthlyRevenueChart
                monthlyData={monthlyChartData}
                isMobile={isMobile}
              />
            </Col>
            <Col xs={24} lg={9}>
              <CourseBreakdownCard
                courseStats={courseStats}
                isMobile={isMobile}
              />
            </Col>
          </Row>

          {/* ── Hàng 3: Lớp sắp diễn ra + Học viên còn nợ / Đăng ký gần đây ── */}
          <DashboardActionPanels
            upcomingSessions={upcomingSessions}
            unpaidStudents={unpaidStudents}
            recentStudents={recentStudents}
            isMobile={isMobile}
            onNavigate={navigate}
          />

          {/* ── Hàng 4: Thanh tóm tắt nhanh danh mục hệ thống ── */}
          <div
            style={{
              background: '#FAFBFD',
              border: '1px solid #EEF2F6',
              borderRadius: 12,
              padding: isMobile ? '12px 14px' : '12px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: isMobile ? 12 : 22,
                fontSize: 12.5,
                color: '#475569',
              }}
            >
              <span
                onClick={() => navigate('/admin/campaigns')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                }}
              >
                <BookOutlined style={{ color: '#1E4DB7' }} />
                <span>
                  <strong style={{ color: '#0F172A' }}>{systemStats.visibleCampaigns}</strong>/
                  {systemStats.totalCampaigns} khóa đang hiển thị
                </span>
              </span>

              <span
                onClick={() => navigate('/admin/campaigns')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                }}
              >
                <FireOutlined style={{ color: '#EF4444' }} />
                <span>
                  <strong style={{ color: '#0F172A' }}>{systemStats.hotCampaigns}</strong> khóa gắn nhãn HOT
                </span>
              </span>

              <span
                onClick={() => navigate('/admin/sessions')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                }}
              >
                <CalendarOutlined style={{ color: '#0284C7' }} />
                <span>
                  <strong style={{ color: '#0F172A' }}>{systemStats.totalSessions}</strong> lớp trong phạm vi lọc
                </span>
              </span>

              <span
                onClick={() => navigate('/admin/feedbacks')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                }}
              >
                <PictureOutlined style={{ color: '#10B981' }} />
                <span>
                  <strong style={{ color: '#0F172A' }}>{systemStats.visibleFeedbacks}</strong>/
                  {systemStats.totalFeedbacks} ảnh feedback đang hiện
                </span>
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
