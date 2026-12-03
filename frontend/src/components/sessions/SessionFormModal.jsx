import { useMemo, useEffect } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  Button,
  Flex,
  Grid,
  Switch,
  Typography,
  App,
} from 'antd';
import {
  PlusOutlined,
  DeleteOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import ResponsiveModal from '../common/ResponsiveModal';
import {
  buildDisabledDate,
  getSessionScheduleGroups,
  parseMonthKey,
} from '../../utils/formatters';

const { Text } = Typography;

const TIME_SLOT_REGEX = /^\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/;

const createEmptyGroup = (idSuffix = Date.now()) => ({
  id: `group-${idSuffix}-${Math.random().toString(36).slice(2, 6)}`,
  studyDates: [],
  timeSlot: '',
});

/**
 * Custom Form Control quản lý danh sách các dòng [Chọn các ngày học] + [Khung giờ học]
 * Tách khỏi Form.List của Antd để tránh hoàn toàn lỗi nhân bản input khi Vite Hot-Reload,
 * đồng thời tích hợp mượt với Form.Item mà không cần setState trong useEffect.
 */
function ScheduleGroupsField({ value, onChange, selectedMonth, isDesktop }) {
  const groups = useMemo(
    () => (Array.isArray(value) && value.length > 0 ? value : [createEmptyGroup(1)]),
    [value]
  );

  // Mở lịch DatePicker đúng tại tháng khai giảng đang chọn (vẫn bấm mũi tên sang tháng kế tiếp được)
  const defaultPickerDate = useMemo(() => {
    const parsed = parseMonthKey(selectedMonth);
    if (!parsed) return dayjs();
    return dayjs()
      .year(parsed.year)
      .month(parsed.month - 1)
      .date(1)
      .startOf('day');
  }, [selectedMonth]);

  const disabledDateFn = useMemo(
    () => buildDisabledDate(selectedMonth),
    [selectedMonth]
  );

  const handleAddGroup = () => {
    onChange?.([...groups, createEmptyGroup(groups.length + 1)]);
  };

  const handleRemoveGroup = (index) => {
    if (groups.length <= 1) return;
    onChange?.(groups.filter((_, idx) => idx !== index));
  };

  const handleUpdateGroup = (index, patch) => {
    onChange?.(
      groups.map((g, idx) => (idx === index ? { ...g, ...patch } : g))
    );
  };

  // Xem trước trực tiếp thứ tự các buổi học (Buổi 1, Buổi 2, Buổi 3, Buổi 4...) kèm Ngày + Khung giờ
  const previewLessons = useMemo(() => {
    const items = [];
    groups.forEach((g) => {
      if (!g) return;
      const slot = (g.timeSlot || '').trim();
      (g.studyDates || []).forEach((d) => {
        if (d && dayjs(d).isValid()) {
          items.push({
            date: dayjs(d),
            timeSlot: slot,
          });
        }
      });
    });
    items.sort((a, b) => a.date.valueOf() - b.date.valueOf());
    return items.map((item, idx) => ({
      ...item,
      lessonNumber: idx + 1,
    }));
  }, [groups]);

  return (
    <div>
      <Flex
        justify="space-between"
        align="center"
        style={{ marginBottom: 8 }}
      >
        <div>
          <Text strong style={{ fontSize: 13.5, color: '#0F172A' }}>
            Ngày học &amp; Khung giờ
          </Text>
          {groups.length > 1 && (
            <span
              style={{
                marginLeft: 8,
                fontSize: 11.5,
                fontWeight: 600,
                color: '#1E4DB7',
                background: '#EFF6FF',
                padding: '2px 8px',
                borderRadius: 999,
              }}
            >
              {groups.length} khung giờ
            </span>
          )}
        </div>

        <Button
          type="dashed"
          size="small"
          icon={<PlusOutlined />}
          onClick={handleAddGroup}
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            borderRadius: 7,
            color: '#1E4DB7',
            borderColor: '#93C5FD',
            background: '#EFF6FF',
          }}
          id="btn-add-schedule-group"
        >
          Thêm khung giờ khác
        </Button>
      </Flex>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {groups.map((group, index) => {
          const isMulti = groups.length > 1;
          return (
            <div
              key={group.id || index}
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 10,
                padding: '12px',
              }}
            >
              {isMulti && (
                <Flex
                  justify="space-between"
                  align="center"
                  style={{ marginBottom: 8 }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#1E4DB7',
                      textTransform: 'uppercase',
                      letterSpacing: 0.3,
                    }}
                  >
                    Khung giờ #{index + 1}
                  </Text>
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={() => handleRemoveGroup(index)}
                    style={{ height: 22, padding: '0 6px', fontSize: 12 }}
                  >
                    Xóa
                  </Button>
                </Flex>
              )}

              <Flex
                gap={10}
                vertical={!isDesktop}
                align={isDesktop ? 'flex-start' : 'stretch'}
              >
                {/* Ô 1: Chọn các ngày học (VD: Ngày 2, 9) */}
                <div style={{ flex: 3, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 500,
                      color: '#334155',
                      marginBottom: 5,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <CalendarOutlined style={{ color: '#64748B', fontSize: 12 }} />
                    <span>Chọn các ngày học</span>
                  </div>
                  <DatePicker
                    key={`${group.id || index}-${selectedMonth || 'none'}`}
                    multiple
                    format="DD/MM"
                    disabled={!selectedMonth}
                    defaultPickerValue={defaultPickerDate}
                    disabledDate={disabledDateFn}
                    value={group.studyDates || []}
                    onChange={(dates) =>
                      handleUpdateGroup(index, { studyDates: dates || [] })
                    }
                    placeholder={
                      selectedMonth ? 'VD: Chọn ngày 10/12, 02/01...' : 'Chọn tháng khai giảng trước...'
                    }
                    style={{ width: '100%' }}
                    id={index === 0 ? 'input-study-dates' : `input-study-dates-${index}`}
                    allowClear
                  />
                </div>

                {/* Ô 2: Nhập khung giờ của các ngày đó (VD: 09:30 - 11:45) */}
                <div style={{ flex: 2, minWidth: isDesktop ? 165 : 0 }}>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 500,
                      color: '#334155',
                      marginBottom: 5,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <ClockCircleOutlined style={{ color: '#64748B', fontSize: 12 }} />
                    <span>Khung giờ học</span>
                  </div>
                  <Input
                    value={group.timeSlot || ''}
                    onChange={(e) =>
                      handleUpdateGroup(index, { timeSlot: e.target.value })
                    }
                    placeholder="VD: 09:30 - 11:45"
                    maxLength={17}
                    id={index === 0 ? 'input-time-slot' : `input-time-slot-${index}`}
                  />
                </div>
              </Flex>
            </div>
          );
        })}
      </div>

      <div style={{ fontSize: 12, color: '#64748B', marginTop: 6 }}>
        {!selectedMonth
          ? 'Chọn khóa học và tháng khai giảng trước để bật lịch chọn ngày.'
          : 'Có thể chọn ngày trong tháng khai giảng và vắt sang tháng kế tiếp (VD: 10/12, 23/12, 28/12 và 02/01). Hệ thống tự xếp đúng thứ tự Buổi 1, 2, 3...'}
      </div>

      {/* ── Xem trước trực quan các ô Buổi 1, Buổi 2, Buổi 3, Buổi 4... ── */}
      {previewLessons.length > 0 && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: 10,
            padding: '10px 12px',
            marginTop: 12,
          }}
        >
          <Flex justify="space-between" align="center" style={{ marginBottom: 8 }}>
            <Text style={{ fontSize: 12.5, fontWeight: 600, color: '#0F172A' }}>
              Xem trước thẻ lịch học ({previewLessons.length} buổi)
            </Text>
            <Text type="secondary" style={{ fontSize: 11.5 }}>
              Tự động xếp theo ngày
            </Text>
          </Flex>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 6,
            }}
          >
            {previewLessons.map((lesson, idx) => (
              <div
                key={idx}
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: 8,
                  padding: '6px 9px',
                  textAlign: 'center',
                }}
              >
                <Flex justify="space-between" align="center" style={{ marginBottom: 3 }}>
                  <span style={{ fontSize: 10.5, color: '#64748B', fontWeight: 600 }}>
                    Buổi {lesson.lessonNumber}
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A' }}>
                    {lesson.date.format('DD/MM')}
                  </span>
                </Flex>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: lesson.timeSlot ? '#1E4DB7' : '#94A3B8',
                    background: lesson.timeSlot ? '#EFF6FF' : '#F1F5F9',
                    borderRadius: 5,
                    padding: '2px 6px',
                  }}
                >
                  {lesson.timeSlot || 'Chưa nhập giờ'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Modal / Drawer Thêm hoặc Chỉnh sửa Lớp học
 */
export default function SessionFormModal({
  open,
  editTarget,
  campaigns,
  defaultCampaignId,
  defaultMonth,
  submitting,
  onClose,
  onSubmit,
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const screens = Grid.useBreakpoint();

  const selectedCampaignId = Form.useWatch('campaignId', form);
  const selectedMonth = Form.useWatch('campaignMonth', form);

  const monthOptionsForForm = useMemo(() => {
    if (!selectedCampaignId) return [];
    const camp = campaigns.find((c) => c._id === selectedCampaignId);
    return (camp?.months ?? []).map((m) => ({ value: m, label: `Tháng ${m}` }));
  }, [selectedCampaignId, campaigns]);

  // Đồng bộ & xóa sạch dữ liệu cũ mỗi khi mở modal hoặc chuyển đổi giữa Thêm mới / Chỉnh sửa
  useEffect(() => {
    if (!open) return;
    if (editTarget) {
      const existingGroups = getSessionScheduleGroups(editTarget);
      const mappedGroups =
        existingGroups.length > 0
          ? existingGroups.map((g, idx) => ({
              id: `edit-group-${idx}-${Date.now()}`,
              timeSlot: g.timeSlot ?? '',
              studyDates: (g.studyDates ?? []).map((d) => dayjs(d)),
            }))
          : [createEmptyGroup(1)];

      form.setFieldsValue({
        campaignId: editTarget.campaignId?._id ?? editTarget.campaignId,
        campaignMonth: editTarget.campaignMonth,
        classCode: editTarget.classCode ?? '',
        maxCapacity: editTarget.maxCapacity,
        scheduleGroups: mappedGroups,
        isPublicVisible: !editTarget.isHidden,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        campaignId: defaultCampaignId ?? undefined,
        campaignMonth: defaultMonth ?? undefined,
        classCode: '',
        maxCapacity: null,
        scheduleGroups: [createEmptyGroup(1)],
        isPublicVisible: true,
      });
    }
  }, [open, editTarget, defaultCampaignId, defaultMonth, form]);

  const clearAllGroupDates = () => {
    const currentGroups = form.getFieldValue('scheduleGroups') || [createEmptyGroup(1)];
    form.setFieldsValue({
      scheduleGroups: currentGroups.map((g) => ({
        ...g,
        studyDates: [],
      })),
    });
  };

  const onCampaignChange = () => {
    form.setFieldsValue({ campaignMonth: undefined });
    clearAllGroupDates();
  };

  const onMonthChange = () => {
    clearAllGroupDates();
  };

  const handleClose = () => {
    form.resetFields();
    onClose?.();
  };

  const handleOk = async () => {
    let values;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    const groups = values.scheduleGroups || [];
    if (groups.length === 0) {
      message.error('Vui lòng nhập ít nhất một lịch học.');
      return;
    }

    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      const slot = (g.timeSlot || '').trim();
      const dates = g.studyDates || [];
      const labelPrefix = groups.length > 1 ? `Khung giờ #${i + 1}: ` : '';

      if (!dates.length) {
        message.error(`${labelPrefix}Vui lòng chọn ít nhất một ngày học.`);
        return;
      }
      if (!slot) {
        message.error(`${labelPrefix}Vui lòng nhập khung giờ học.`);
        return;
      }
      if (!TIME_SLOT_REGEX.test(slot)) {
        message.error(
          `${labelPrefix}Khung giờ "${slot}" chưa đúng định dạng 'HH:mm - HH:mm' (VD: 09:30 - 11:45).`
        );
        return;
      }
    }

    const normalizedGroups = groups.map((g) => ({
      timeSlot: (g.timeSlot || '').trim(),
      studyDates: (g.studyDates || []).map((d) => dayjs(d).format('YYYY-MM-DD')),
    }));

    const uniqueSlots = [...new Set(normalizedGroups.map((g) => g.timeSlot))];
    // Nếu chỉ có 1 khung giờ thì gửi chính khung giờ đó; nếu có nhiều khung giờ thì gửi khung giờ đầu tiên ở trường `timeSlot`
    // (để không bị lỗi nếu server backend chưa kịp restart và vẫn chạy hàm parseTimeSlot cũ), còn chi tiết đầy đủ nằm trong `scheduleGroups`.
    const combinedTimeSlot =
      uniqueSlots.length === 1 ? uniqueSlots[0] : uniqueSlots[0] || '';
    const combinedStudyDates = [
      ...new Set(normalizedGroups.flatMap((g) => g.studyDates)),
    ].sort();

    // Kiểm tra buổi đầu tiên (ngày khai giảng) phải thuộc tháng khai giảng đang chọn
    const parsedTargetMonth = parseMonthKey(values.campaignMonth);
    if (parsedTargetMonth && combinedStudyDates.length > 0) {
      const firstDate = dayjs(combinedStudyDates[0]);
      if (
        firstDate.month() + 1 !== parsedTargetMonth.month ||
        firstDate.year() !== parsedTargetMonth.year
      ) {
        message.error(
          `Ngày khai giảng (buổi đầu tiên: ${firstDate.format('DD/MM/YYYY')}) phải thuộc tháng ${values.campaignMonth}.`
        );
        return;
      }
    }

    onSubmit({
      campaignId: values.campaignId,
      campaignMonth: values.campaignMonth,
      classCode: values.classCode.trim().toUpperCase(),
      maxCapacity: values.maxCapacity,
      scheduleGroups: normalizedGroups,
      timeSlot: combinedTimeSlot,
      studyDates: combinedStudyDates,
      isHidden: !values.isPublicVisible,
    });
  };

  return (
    <ResponsiveModal
      title={editTarget ? `Sửa lớp học ${editTarget.classCode}` : 'Thêm Lớp học mới'}
      open={open}
      onClose={handleClose}
      onSubmit={handleOk}
      submitText={editTarget ? 'Lưu thay đổi' : 'Tạo mới'}
      submitting={submitting}
      submitButtonId="drawer-btn-submit-session"
      width={580}
    >
      <Form
        form={form}
        layout="vertical"
        style={{ marginTop: screens.md ? 14 : 8 }}
        requiredMark="optional"
      >
        <Form.Item
          name="campaignId"
          label="Khóa học"
          rules={[{ required: true, message: 'Vui lòng chọn khóa học.' }]}
          style={{ marginBottom: 14 }}
        >
          <Select
            placeholder="Chọn khóa học..."
            showSearch
            optionFilterProp="label"
            onChange={onCampaignChange}
            allowClear
            id="select-campaign"
            options={campaigns.map((c) => ({ value: c._id, label: c.title }))}
          />
        </Form.Item>

        <Form.Item
          name="campaignMonth"
          label="Tháng khai giảng"
          rules={[{ required: true, message: 'Vui lòng chọn tháng khai giảng.' }]}
          extra={!selectedCampaignId ? 'Chọn khóa học trước để xem các tháng có sẵn.' : undefined}
          style={{ marginBottom: 14 }}
        >
          <Select
            placeholder={selectedCampaignId ? 'Chọn tháng...' : '— Chọn khóa học trước —'}
            disabled={!selectedCampaignId}
            options={monthOptionsForForm}
            onChange={onMonthChange}
            allowClear
            id="select-campaign-month"
          />
        </Form.Item>

        <Flex gap={12}>
          <Form.Item
            name="classCode"
            label="Mã lớp"
            style={{ flex: 1, marginBottom: 16 }}
            rules={[{ required: true, message: 'Nhập mã lớp.' }]}
          >
            <Input
              placeholder="VD: K02, 1:1-TIÊN"
              maxLength={30}
              style={{ textTransform: 'uppercase' }}
              id="input-class-code"
            />
          </Form.Item>

          <Form.Item
            name="maxCapacity"
            label="Sĩ số tối đa"
            style={{ flex: 1, marginBottom: 16 }}
            rules={[{ required: true, message: 'Nhập sĩ số.' }]}
          >
            <InputNumber
              min={1}
              max={999}
              style={{ width: '100%' }}
              placeholder="VD: 4"
              id="input-max-capacity"
            />
          </Form.Item>
        </Flex>

        <Form.Item name="scheduleGroups" style={{ marginBottom: 16 }}>
          <ScheduleGroupsField
            selectedMonth={selectedMonth}
            isDesktop={Boolean(screens.sm)}
          />
        </Form.Item>

        <div
          style={{
            background: '#fafafa',
            border: '1px solid #f0f0f0',
            borderRadius: 8,
            padding: '10px 14px',
            marginTop: 4,
          }}
        >
          <Flex justify="space-between" align="center" gap={12}>
            <div>
              <Text strong style={{ display: 'block', fontSize: 13.5 }}>
                Hiển thị trên trang lịch học Public
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Tắt nếu đây là lớp nội bộ / lớp ôn tập không muốn khách ngoài nhìn thấy
              </Text>
            </div>
            <Form.Item name="isPublicVisible" valuePropName="checked" noStyle>
              <Switch
                checkedChildren="Hiện"
                unCheckedChildren="Ẩn"
                id="switch-session-public"
              />
            </Form.Item>
          </Flex>
        </div>
      </Form>
    </ResponsiveModal>
  );
}
