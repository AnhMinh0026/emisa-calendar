import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  Button,
  Grid,
  Flex,
  Row,
  Col,
  Switch,
  Typography,
  Tag,
  App,
  Spin,
} from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  CalendarOutlined,
  LeftOutlined,
  RightOutlined,
  PictureOutlined,
  CloudUploadOutlined,
  DeleteOutlined,
  FireFilled,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../services/api';
import { moneyFormatter, moneyParser } from '../../utils/formatters';
import ResponsiveModal from '../common/ResponsiveModal';
import CampaignDetailImagesUploader from './CampaignDetailImagesUploader';

const { Text } = Typography;

const MONTHS_IN_YEAR = [
  '01', '02', '03', '04', '05', '06',
  '07', '08', '09', '10', '11', '12',
];

/**
 * Sắp xếp mảng tháng 'MM/YYYY' tăng dần theo thời gian
 */
function sortMonthKeys(list = []) {
  return [...list].sort((a, b) => {
    const [mA, yA] = String(a).split('/').map(Number);
    const [mB, yB] = String(b).split('/').map(Number);
    return yA !== yB ? yA - yB : mA - mB;
  });
}

/**
 * Bộ chọn Tháng trực quan dạng lưới 12 tháng theo từng Năm (Dành cho Web).
 * Cho phép chọn bất kỳ năm nào tùy ý qua DatePicker Năm hoặc nút tiến/lùi năm (‹ / ›).
 */
function CampaignMonthGridPicker({ value = [], onChange }) {
  const [selectedYear, setSelectedYear] = useState(null);
  const selectedSet = useMemo(() => new Set(value), [value]);

  const defaultYearFromValue = useMemo(() => {
    if (value && value.length > 0) {
      const [, firstYr] = String(value[0]).split('/');
      if (firstYr && !Number.isNaN(Number(firstYr))) {
        return Number(firstYr);
      }
    }
    return dayjs().year();
  }, [value]);

  const currentYear = selectedYear ?? defaultYearFromValue;

  // Thống kê số tháng đã chọn theo từng năm để hiển thị lối tắt chuyển nhanh
  const yearsWithSelection = useMemo(() => {
    const counts = {};
    (value ?? []).forEach((mk) => {
      const [, yyyy] = String(mk).split('/');
      const yr = Number(yyyy);
      if (!Number.isNaN(yr)) {
        counts[yr] = (counts[yr] || 0) + 1;
      }
    });
    return Object.entries(counts)
      .map(([yr, count]) => ({ year: Number(yr), count }))
      .sort((a, b) => a.year - b.year);
  }, [value]);

  const toggleMonth = (mm) => {
    const key = `${mm}/${currentYear}`;
    const next = selectedSet.has(key)
      ? value.filter((item) => item !== key)
      : [...value, key];
    onChange?.(sortMonthKeys(next));
  };

  const removeMonthKey = (key) => {
    onChange?.(sortMonthKeys(value.filter((item) => item !== key)));
  };

  const yearMonthKeys = useMemo(
    () => MONTHS_IN_YEAR.map((mm) => `${mm}/${currentYear}`),
    [currentYear]
  );

  const selectedInCurrentYear = useMemo(
    () => yearMonthKeys.filter((k) => selectedSet.has(k)).length,
    [yearMonthKeys, selectedSet]
  );

  const isAllCurrentYearSelected = selectedInCurrentYear === 12;

  const handleToggleAllInYear = () => {
    if (isAllCurrentYearSelected) {
      const next = value.filter((k) => !k.endsWith(`/${currentYear}`));
      onChange?.(sortMonthKeys(next));
    } else {
      const merged = new Set([...value, ...yearMonthKeys]);
      onChange?.(sortMonthKeys(Array.from(merged)));
    }
  };

  const sortedSelected = useMemo(() => sortMonthKeys(value), [value]);

  return (
    <div
      style={{
        background: '#F8FAFC',
        border: '1px solid #E2E8F0',
        borderRadius: 12,
        padding: 14,
      }}
    >
      {/* Thanh điều hướng Năm tùy ý (‹ Năm YYYY ›) + Các năm đang có tháng được chọn + Chọn nhanh cả năm */}
      <Flex
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={8}
        style={{ marginBottom: 12 }}
      >
        <Flex align="center" gap={8} wrap="wrap">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: 8,
              padding: 2,
              gap: 2,
            }}
          >
            <Button
              type="text"
              size="small"
              icon={<LeftOutlined style={{ fontSize: 11 }} />}
              onClick={() => setSelectedYear(currentYear - 1)}
              title="Năm trước"
              style={{ width: 26, height: 26 }}
            />
            <DatePicker
              picker="year"
              size="small"
              allowClear={false}
              inputReadOnly
              value={dayjs().year(currentYear)}
              onChange={(date) => {
                if (date) setSelectedYear(date.year());
              }}
              format={(val) => `Năm ${val.year()}`}
              variant="borderless"
              style={{ width: 105, fontWeight: 700, padding: '0 4px' }}
              id="picker-campaign-year-web"
            />
            <Button
              type="text"
              size="small"
              icon={<RightOutlined style={{ fontSize: 11 }} />}
              onClick={() => setSelectedYear(currentYear + 1)}
              title="Năm tiếp theo"
              style={{ width: 26, height: 26 }}
            />
          </div>

          {/* Hiển thị các năm đang có tháng được chọn để nhảy nhanh qua lại */}
          {yearsWithSelection.map(({ year, count }) => {
            const isActive = year === currentYear;
            return (
              <button
                key={year}
                type="button"
                onClick={() => setSelectedYear(year)}
                style={{
                  border: isActive ? '1px solid #3B82F6' : '1px solid #E2E8F0',
                  background: isActive ? '#EFF6FF' : '#FFFFFF',
                  color: isActive ? '#1D4ED8' : '#475569',
                  borderRadius: 999,
                  padding: '3px 10px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span>{year}</span>
                <span
                  style={{
                    background: isActive ? '#DBEAFE' : '#F1F5F9',
                    color: isActive ? '#1D4ED8' : '#64748B',
                    borderRadius: 999,
                    padding: '0 6px',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </Flex>

        <button
          type="button"
          onClick={handleToggleAllInYear}
          style={{
            border: '1px solid #CBD5E1',
            background: '#FFFFFF',
            color: '#334155',
            borderRadius: 7,
            padding: '4px 10px',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {isAllCurrentYearSelected
            ? `Bỏ chọn năm ${currentYear}`
            : `Chọn cả năm ${currentYear}`}
        </button>
      </Flex>

      {/* Lưới 12 nút Tháng (3 cột x 4 hàng) cân đối trong cột bên phải của Modal Desktop */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 8,
        }}
      >
        {MONTHS_IN_YEAR.map((mm) => {
          const key = `${mm}/${currentYear}`;
          const isSelected = selectedSet.has(key);

          return (
            <button
              key={key}
              type="button"
              onClick={() => toggleMonth(mm)}
              style={{
                height: 38,
                borderRadius: 8,
                border: isSelected
                  ? '1.5px solid #2563EB'
                  : '1px solid #CBD5E1',
                background: isSelected ? '#EFF6FF' : '#FFFFFF',
                color: isSelected ? '#1D4ED8' : '#1E293B',
                fontWeight: isSelected ? 700 : 500,
                fontSize: 13.5,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
                boxShadow: isSelected
                  ? '0 2px 6px rgba(37, 99, 235, 0.12)'
                  : '0 1px 2px rgba(15, 23, 42, 0.03)',
              }}
            >
              {isSelected && <CheckOutlined style={{ fontSize: 12 }} />}
              <span>Tháng {Number(mm)}</span>
            </button>
          );
        })}
      </div>

      {/* Thanh tóm tắt các tháng đã chọn (có thể bấm X để xóa nhanh từng tháng) */}
      <div
        style={{
          marginTop: 12,
          paddingTop: 10,
          borderTop: '1px dashed #CBD5E1',
        }}
      >
        <Flex
          justify="space-between"
          align="center"
          style={{ marginBottom: sortedSelected.length > 0 ? 8 : 0 }}
        >
          <Text style={{ fontSize: 12.5, color: '#475569', fontWeight: 600 }}>
            <CalendarOutlined style={{ marginRight: 6, color: '#2563EB' }} />
            Đã chọn ({sortedSelected.length} tháng)
          </Text>
          {sortedSelected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange?.([])}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#DC2626',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              Bỏ chọn tất cả
            </button>
          )}
        </Flex>

        {sortedSelected.length > 0 ? (
          <Flex gap={6} wrap="wrap">
            {sortedSelected.map((mk) => (
              <Tag
                key={mk}
                closable
                onClose={(e) => {
                  e.preventDefault();
                  removeMonthKey(mk);
                }}
                closeIcon={<CloseOutlined style={{ fontSize: 10, color: '#1D4ED8' }} />}
                style={{
                  margin: 0,
                  padding: '3px 9px',
                  borderRadius: 6,
                  background: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  color: '#1E40AF',
                  fontSize: 12.5,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                Tháng {mk}
              </Tag>
            ))}
          </Flex>
        ) : (
          <Text type="secondary" style={{ fontSize: 12.5 }}>
            Chưa chọn tháng nào. Hãy bấm vào các ô tháng phía trên để chọn.
          </Text>
        )}
      </div>
    </div>
  );
}

/**
 * Bộ chọn Tháng trên Mobile: Giữ nguyên ô Select multiple gọn gàng như cũ,
 * kèm bộ chọn Năm tùy ý (‹ Năm YYYY › + DatePicker Năm) ở góc phải để chọn bất kỳ năm nào.
 */
function MobileCampaignMonthSelect({ value = [], onChange }) {
  const [selectedYear, setSelectedYear] = useState(null);

  const defaultYear = useMemo(() => {
    if (value && value.length > 0) {
      const [, firstYr] = String(value[0]).split('/');
      if (firstYr && !Number.isNaN(Number(firstYr))) {
        return Number(firstYr);
      }
    }
    return dayjs().year();
  }, [value]);

  const activeYear = selectedYear ?? defaultYear;

  const monthOptions = useMemo(() => {
    const currentYearOpts = MONTHS_IN_YEAR.map((mm) => ({
      value: `${mm}/${activeYear}`,
      label: `Tháng ${Number(mm)}/${activeYear}`,
    }));
    const currentYearSet = new Set(currentYearOpts.map((o) => o.value));
    const otherSelectedOpts = (value ?? [])
      .filter((mk) => !currentYearSet.has(mk))
      .map((mk) => {
        const [mm, yyyy] = String(mk).split('/');
        return {
          value: mk,
          label: `Tháng ${Number(mm)}/${yyyy}`,
        };
      });
    return [...currentYearOpts, ...otherSelectedOpts];
  }, [activeYear, value]);

  return (
    <div>
      <Flex justify="space-between" align="center" style={{ marginBottom: 8 }}>
        <Text style={{ fontSize: 14, color: 'rgba(0, 0, 0, 0.88)' }}>
          Các tháng của khóa học
        </Text>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: '#FFFFFF',
            border: '1px solid #D9D9D9',
            borderRadius: 6,
            padding: 1,
          }}
        >
          <Button
            type="text"
            size="small"
            icon={<LeftOutlined style={{ fontSize: 10 }} />}
            onClick={() => setSelectedYear(activeYear - 1)}
            style={{ width: 24, height: 24 }}
          />
          <DatePicker
            picker="year"
            size="small"
            allowClear={false}
            inputReadOnly
            value={dayjs().year(activeYear)}
            onChange={(date) => {
              if (date) setSelectedYear(date.year());
            }}
            format={(val) => `Năm ${val.year()}`}
            variant="borderless"
            style={{ width: 96, fontWeight: 600, padding: '0 2px' }}
            id="select-campaign-year-mobile"
          />
          <Button
            type="text"
            size="small"
            icon={<RightOutlined style={{ fontSize: 10 }} />}
            onClick={() => setSelectedYear(activeYear + 1)}
            style={{ width: 24, height: 24 }}
          />
        </div>
      </Flex>
      <Select
        mode="multiple"
        placeholder={`Chọn tháng năm ${activeYear}...`}
        value={value}
        onChange={(next) => onChange?.(sortMonthKeys(next))}
        options={monthOptions}
        showSearch
        optionFilterProp="label"
        allowClear
        style={{ width: '100%' }}
        id="select-campaign-months"
      />
    </div>
  );
}

/**
 * Modal / Drawer Thêm hoặc Chỉnh sửa Khóa học
 */
export default function CampaignFormModal({
  open,
  editTarget,
  submitting,
  onClose,
  onSubmit,
}) {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const fileInputRef = useRef(null);

  const thumbnailUrl = Form.useWatch('thumbnailUrl', form) ?? '';
  const detailImages = Form.useWatch('detailImages', form) ?? [];
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingDetailImg, setUploadingDetailImg] = useState(false);

  // Đồng bộ & xóa sạch state cũ mỗi khi mở modal hoặc chuyển đổi giữa Thêm mới / Chỉnh sửa
  useEffect(() => {
    if (!open) return;
    if (editTarget) {
      form.setFieldsValue({
        title: editTarget.title ?? '',
        price: editTarget.price ?? null,
        totalSessions: editTarget.totalSessions ?? null,
        classSize: editTarget.classSize ?? '',
        description: editTarget.description ?? '',
        isHot: Boolean(editTarget.isHot),
        months: editTarget.months ?? [],
        thumbnailUrl: editTarget.thumbnailUrl ?? '',
        thumbnailPublicId: editTarget.thumbnailPublicId ?? '',
        detailImages: Array.isArray(editTarget.detailImages) ? editTarget.detailImages : [],
        isDetailVisible: !editTarget.isDetailHidden,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        title: '',
        price: null,
        totalSessions: null,
        classSize: '',
        description: '',
        isHot: false,
        months: [],
        thumbnailUrl: '',
        thumbnailPublicId: '',
        detailImages: [],
        isDetailVisible: true,
      });
    }
  }, [open, editTarget, form]);

  const handleClose = () => {
    form.resetFields();
    onClose?.();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      message.warning('Vui lòng chọn định dạng file hình ảnh (JPG, PNG, WEBP...).');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      message.warning('Kích thước ảnh không được vượt quá 8MB.');
      return;
    }

    setUploadingImg(true);
    try {
      const formData = new FormData();
      formData.append('thumbnail', file);

      const res = await api.post('/campaigns/upload-thumbnail', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 45000,
      });

      if (res.data?.success && res.data?.data?.thumbnailUrl) {
        form.setFieldsValue({
          thumbnailUrl: res.data.data.thumbnailUrl,
          thumbnailPublicId: res.data.data.thumbnailPublicId || '',
        });
        message.success('Đã tải ảnh thumbnail lên Cloudinary!');
      } else {
        message.error(res.data?.message || 'Tải ảnh thất bại.');
      }
    } catch (err) {
      message.error(err.message || 'Không thể tải ảnh lên Cloudinary. Hãy kiểm tra cấu hình.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleRemoveThumbnail = () => {
    form.setFieldsValue({
      thumbnailUrl: '',
      thumbnailPublicId: '',
    });
  };

  const handleOk = async () => {
    if (uploadingImg || uploadingDetailImg) {
      message.info('Đang tải ảnh lên, vui lòng đợi giây lát...');
      return;
    }
    try {
      const values = await form.validateFields();
      onSubmit({
        title: values.title.trim(),
        price: values.price !== undefined && values.price !== null && values.price !== '' ? Number(values.price) : null,
        totalSessions:
          values.totalSessions !== undefined && values.totalSessions !== null && values.totalSessions !== ''
            ? Number(values.totalSessions)
            : null,
        classSize: values.classSize?.trim() ?? '',
        description: values.description?.trim() ?? '',
        isHot: Boolean(values.isHot),
        months: values.months,
        thumbnailUrl: values.thumbnailUrl?.trim() ?? '',
        thumbnailPublicId: values.thumbnailPublicId?.trim() ?? '',
        detailImages: Array.isArray(values.detailImages) ? values.detailImages : [],
        isDetailHidden: values.isDetailVisible === false,
      });
    } catch {
      // Lỗi validate trên form
    }
  };

  return (
    <ResponsiveModal
      title={editTarget ? 'Chỉnh sửa Khóa học' : 'Thêm Khóa học mới'}
      open={open}
      onClose={handleClose}
      onSubmit={handleOk}
      submitText={editTarget ? 'Lưu thay đổi' : 'Tạo mới'}
      submitting={submitting || uploadingImg || uploadingDetailImg}
      submitButtonId="drawer-btn-submit-campaign"
      width={1040}
    >
      <Form
        form={form}
        layout="vertical"
        style={{ marginTop: screens.md ? 8 : 4 }}
      >
        <Form.Item name="thumbnailUrl" hidden>
          <Input />
        </Form.Item>
        <Form.Item name="thumbnailPublicId" hidden>
          <Input />
        </Form.Item>
        <Form.Item name="detailImages" hidden>
          <Input />
        </Form.Item>

        <Row gutter={[20, 0]} align="top">
          {/* ── Cột trái (Web): Thông tin cơ bản, Ảnh bìa & 4 trường hiển thị ── */}
          <Col xs={24} md={13}>
            <Form.Item
              name="title"
              label="Tiêu đề khóa học"
              style={{ marginBottom: 14 }}
              rules={[{ required: true, message: 'Vui lòng nhập tiêu đề khóa học.' }]}
            >
              <Input
                placeholder="VD: Khoá học 899K Basic 2027"
                maxLength={100}
                showCount
                id="input-campaign-title"
              />
            </Form.Item>

            {/* Upload Hình ảnh Thumbnail lên Cloudinary — Dạng thẻ ngang gọn gàng trên Desktop & Mobile */}
            <Form.Item
              label="Ảnh bìa khóa học"
              style={{ marginBottom: 14 }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
                id="input-campaign-thumbnail-file"
              />

              {thumbnailUrl ? (
                <div
                  style={{
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    padding: 10,
                    display: 'flex',
                    flexDirection: screens.sm ? 'row' : 'column',
                    alignItems: screens.sm ? 'center' : 'stretch',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      width: screens.sm ? 124 : '100%',
                      height: screens.sm ? 78 : 150,
                      borderRadius: 8,
                      background: '#F1F5F9',
                      overflow: 'hidden',
                      flexShrink: 0,
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <img
                      src={thumbnailUrl}
                      alt="Course thumbnail preview"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  </div>

                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div>
                      <Text strong style={{ fontSize: 13, color: '#0F172A', display: 'block' }}>
                        Đã tải ảnh bìa lên Cloudinary
                      </Text>
                      <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 2 }}>
                        Thư mục: Calendar/Course · Tỉ lệ 16:10
                      </Text>
                    </div>

                    <Flex gap={8} wrap="wrap">
                      <Button
                        size="small"
                        icon={<CloudUploadOutlined />}
                        loading={uploadingImg}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Đổi ảnh khác
                      </Button>
                      <Button
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        disabled={uploadingImg}
                        onClick={handleRemoveThumbnail}
                      >
                        Xóa ảnh
                      </Button>
                    </Flex>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => !uploadingImg && fileInputRef.current?.click()}
                  style={{
                    border: '1.5px dashed #CBD5E1',
                    borderRadius: 10,
                    background: '#F8FAFC',
                    padding: screens.md ? '12px 14px' : '16px 14px',
                    cursor: uploadingImg ? 'wait' : 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <Spin spinning={uploadingImg} tip="Đang tải ảnh lên Cloudinary...">
                    <Flex
                      align="center"
                      justify={screens.sm ? 'flex-start' : 'center'}
                      vertical={!screens.sm}
                      gap={12}
                      style={{ textAlign: screens.sm ? 'left' : 'center' }}
                    >
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 10,
                          background: '#EFF6FF',
                          color: '#2563EB',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 18,
                          flexShrink: 0,
                        }}
                      >
                        <PictureOutlined />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13.5, color: '#1E293B' }}>
                          Bấm để chọn ảnh bìa khóa học
                        </div>
                        <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                          Tối đa 8MB
                        </div>
                      </div>
                    </Flex>
                  </Spin>
                </div>
              )}
            </Form.Item>

            {/* Khối 4 trường thông tin hiển thị trên thẻ khóa học */}
            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 10,
                padding: screens.md ? '12px 14px 4px' : '12px 12px 4px',
                marginBottom: screens.md ? 0 : 16,
              }}
            >
              <Text
                style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: 0.4,
                  marginBottom: 10,
                }}
              >
                Thông tin hiển thị cho học viên
              </Text>

              <Row gutter={[10, 0]}>
                <Col xs={24} sm={8}>
                  <Form.Item
                    name="price"
                    label="Học phí"
                    style={{ marginBottom: 12 }}
                  >
                    <InputNumber
                      min={0}
                      step={50000}
                      formatter={moneyFormatter}
                      parser={moneyParser}
                      suffix="đ"
                      placeholder="VD: 899,000"
                      style={{ width: '100%' }}
                      id="input-campaign-price"
                    />
                  </Form.Item>
                </Col>

                <Col xs={10} sm={7}>
                  <Form.Item
                    name="totalSessions"
                    label="Số buổi học"
                    style={{ marginBottom: 12 }}
                  >
                    <InputNumber
                      min={1}
                      max={100}
                      precision={0}
                      suffix="buổi"
                      placeholder="VD: 4"
                      style={{ width: '100%' }}
                      id="input-campaign-total-sessions"
                    />
                  </Form.Item>
                </Col>

                <Col xs={14} sm={9}>
                  <Form.Item
                    name="classSize"
                    label="Học viên / lớp"
                    style={{ marginBottom: 12 }}
                  >
                    <Input
                      placeholder="VD: 3-4 hv, 1:1..."
                      maxLength={50}
                      id="input-campaign-class-size"
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="description"
                label="Mô tả chi tiết"
                style={{ marginBottom: 14 }}
              >
                <Input.TextArea
                  autoSize={{ minRows: 3, maxRows: 4 }}
                  placeholder="Mô tả ngắn gọn nội dung học, đối tượng phù hợp và lợi ích khóa học..."
                  maxLength={400}
                  showCount
                  id="input-campaign-description"
                />
              </Form.Item>

              {/* Bật/Tắt nhãn HOT nổi bật trên góc ảnh khóa học */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: 8,
                  padding: '9px 12px',
                  marginBottom: 10,
                }}
              >
                <Flex justify="space-between" align="center" gap={12}>
                  <Flex align="center" gap={8}>
                    <FireFilled style={{ color: '#FF4D4F', fontSize: 15 }} />
                    <div>
                      <Text strong style={{ display: 'block', fontSize: 13, color: '#0F172A' }}>
                        Gắn nhãn nổi bật (HOT)
                      </Text>
                      <Text type="secondary" style={{ fontSize: 11.5 }}>
                        Hiển thị nhãn HOT nổi bật ở góc thẻ khóa học ngoài trang chủ
                      </Text>
                    </div>
                  </Flex>
                  <Form.Item name="isHot" valuePropName="checked" noStyle>
                    <Switch
                      checkedChildren="HOT"
                      unCheckedChildren="Tắt"
                      id="switch-campaign-hot"
                    />
                  </Form.Item>
                </Flex>
              </div>
            </div>
          </Col>

          {/* ── Cột phải (Web): Bộ chọn Các tháng & Ảnh thông tin chi tiết khóa học ── */}
          <Col xs={24} md={11}>
            <Form.Item
              name="months"
              style={{ marginBottom: 16 }}
              label={screens.md ? 'Các tháng của khóa học' : undefined}
              extra={
                screens.md
                  ? 'Bấm trực tiếp vào các ô tháng để chọn hoặc bỏ chọn. Thứ tự sẽ tự động sắp xếp tăng dần.'
                  : 'Chọn năm ở nút nhỏ bên phải rồi chọn một hoặc nhiều tháng. Thứ tự sẽ tự động sắp xếp tăng dần.'
              }
              rules={[
                {
                  required: true,
                  type: 'array',
                  min: 1,
                  message: 'Vui lòng chọn ít nhất một tháng.',
                },
              ]}
            >
              {screens.md ? (
                <CampaignMonthGridPicker key={editTarget?._id ?? 'create'} />
              ) : (
                <MobileCampaignMonthSelect key={editTarget?._id ?? 'create'} />
              )}
            </Form.Item>

            <Form.Item
              label={
                <Flex
                  justify="space-between"
                  align="center"
                  gap={12}
                  style={{ width: '100%' }}
                >
                  <span>Ảnh thông tin chi tiết khóa học (PNG, JPG)</span>
                  <Form.Item name="isDetailVisible" valuePropName="checked" noStyle>
                    <Switch
                      size="small"
                      checkedChildren="Hiện"
                      unCheckedChildren="Ẩn"
                      id="switch-campaign-detail-visible"
                    />
                  </Form.Item>
                </Flex>
              }
              style={{ marginBottom: 4 }}
              extra="Nếu tắt công tắc hoặc không có ảnh nào, nút 'Chi tiết khóa' sẽ tự động ẩn ngoài trang khách."
            >
              <CampaignDetailImagesUploader
                compact
                value={detailImages}
                onChange={(next) => form.setFieldValue('detailImages', next)}
                onUploadingChange={setUploadingDetailImg}
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </ResponsiveModal>
  );
}
