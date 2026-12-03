import dayjs from 'dayjs';

/**
 * Định dạng tiền tệ VNĐ an toàn với null/undefined/NaN
 */
export const fmtMoney = (val, emptyFallback = '0đ') => {
  const n = Number(val);
  if (val === null || val === undefined || isNaN(n)) return emptyFallback;
  if (n === 0) return '0đ';
  return `${n.toLocaleString('vi-VN')}đ`;
};

/**
 * Hiển thị danh sách ngày học dạng chuỗi rút gọn 'DD/MM, DD/MM'
 */
export const formatDates = (dates) => {
  if (!dates?.length) return '—';
  return dates.map((d) => dayjs(d).format('DD/MM')).join(', ');
};

/**
 * Tách { month, year } từ chuỗi 'MM/YYYY' hoặc 'M/YYYY'
 */
export const parseMonthKey = (monthStr) => {
  if (!monthStr || typeof monthStr !== 'string') return null;
  const parts = monthStr.trim().split('/').map((p) => parseInt(p, 10));
  if (parts.length >= 2) {
    const [mm, yyyy] = parts;
    if (!isNaN(mm) && !isNaN(yyyy) && mm >= 1 && mm <= 12) return { month: mm, year: yyyy };
  } else if (parts.length === 1 && !isNaN(parts[0])) {
    const mm = parts[0];
    if (mm >= 1 && mm <= 12) return { month: mm, year: dayjs().year() };
  }
  return null;
};

/**
 * Cho phép chọn ngày thuộc tháng khai giảng campaignMonth ('MM/YYYY')
 * và tháng kế tiếp (hỗ trợ lớp học vắt sang đầu tháng sau, VD: 28/12 và 02/01)
 */
export const buildDisabledDate = (campaignMonth) => {
  if (!campaignMonth) return () => true;
  const parsed = parseMonthKey(campaignMonth);
  if (!parsed) return () => true;
  const nextMonth = parsed.month === 12 ? 1 : parsed.month + 1;
  const nextYear = parsed.month === 12 ? parsed.year + 1 : parsed.year;

  return (current) => {
    if (!current) return false;
    const m = current.month() + 1;
    const y = current.year();
    const inTarget = m === parsed.month && y === parsed.year;
    const inNext = m === nextMonth && y === nextYear;
    return !inTarget && !inNext;
  };
};

/**
 * Nhóm danh sách sessions theo cấu trúc phân cấp Khóa học -> Tháng (dùng cho Admin SessionPage)
 */
export const groupSessionsByCampaign = (sessions) => {
  const groups = {};

  sessions.forEach((session) => {
    const campaignObj = session.campaignId;
    if (!campaignObj?._id) return;

    const cId = campaignObj._id;
    const monthKey = session.campaignMonth ?? '??';

    if (!groups[cId]) {
      groups[cId] = {
        campaign: campaignObj,
        months: {},
        orderedMonths: campaignObj.months ?? [],
      };
    }

    if (!groups[cId].months[monthKey]) {
      groups[cId].months[monthKey] = {
        label: `Tháng ${monthKey}`,
        sessions: [],
      };
    }

    groups[cId].months[monthKey].sessions.push(session);
  });

  return groups;
};

/**
 * Nhóm danh sách sessions cho trang Lịch học khách hàng
 */
export const groupPublicSessions = (sessions) => {
  const groups = {};
  sessions.forEach((s) => {
    if (s.isHidden || s.campaignId?.isHidden) return;
    const c = s.campaignId;
    if (!c?._id) return;
    const cId = c._id;
    const mk = s.campaignMonth ?? '??';
    if (!groups[cId]) groups[cId] = { campaign: c, months: {} };
    if (!groups[cId].months[mk]) groups[cId].months[mk] = [];
    groups[cId].months[mk].push(s);
  });
  return groups;
};

/**
 * Helper formatter & parser cho InputNumber tiền tệ
 */
export const moneyFormatter = (v) => (v ? `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '');
export const moneyParser = (v) => v?.replace(/,/g, '') || 0;

/**
 * Chuẩn hóa danh sách các nhóm lịch học [{ timeSlot, studyDates }] của 1 session.
 * Hỗ trợ tương thích ngược cho cả các lớp cũ chỉ có `timeSlot` và `studyDates`.
 */
export const getSessionScheduleGroups = (session) => {
  if (!session) return [];

  if (Array.isArray(session.scheduleGroups) && session.scheduleGroups.length > 0) {
    return session.scheduleGroups
      .filter((g) => g && (g.timeSlot || (g.studyDates && g.studyDates.length > 0)))
      .map((g) => ({
        timeSlot: g.timeSlot || session.timeSlot || '',
        studyDates: [...(g.studyDates ?? [])].sort((a, b) => new Date(a) - new Date(b)),
      }));
  }

  return [
    {
      timeSlot: session.timeSlot || '',
      studyDates: [...(session.studyDates ?? [])].sort((a, b) => new Date(a) - new Date(b)),
    },
  ];
};

/**
 * Trả về danh sách tất cả các buổi học đã sắp xếp theo trình tự thời gian:
 * [{ date, timeSlot, index }]
 */
export const getSessionFlatLessons = (session) => {
  const groups = getSessionScheduleGroups(session);
  const items = [];

  groups.forEach((g) => {
    (g.studyDates ?? []).forEach((d) => {
      items.push({
        date: d,
        timeSlot: g.timeSlot,
      });
    });
  });

  items.sort((a, b) => {
    const diff = new Date(a.date) - new Date(b.date);
    if (diff !== 0) return diff;
    return String(a.timeSlot).localeCompare(String(b.timeSlot));
  });

  return items.map((item, idx) => ({
    ...item,
    lessonNumber: idx + 1,
  }));
};


