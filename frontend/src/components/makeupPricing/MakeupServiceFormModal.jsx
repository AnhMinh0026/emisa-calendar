import { useEffect } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Select,
  Segmented,
  Switch,
  Flex,
  Tag,
  Typography,
  Row,
  Col,
} from 'antd';
import ResponsiveModal from '../common/ResponsiveModal';
import { moneyFormatter, moneyParser } from '../../utils/formatters';
import {
  PRICE_TYPE_OPTIONS,
  UNIT_SUGGESTIONS,
  formatMakeupPrice,
} from '../../utils/makeupPricing';

const { Text } = Typography;

/**
 * Modal / Drawer Thêm mới hoặc Chỉnh sửa từng Dịch vụ & Giá tiền Makeup.
 * Hỗ trợ đầy đủ 3 kiểu giá: cố định, khoảng giá (từ - đến), tùy chỉnh/phụ phí không giá.
 */
export default function MakeupServiceFormModal({
  open,
  editTarget,
  defaultCategoryId,
  defaultOrder = 1,
  categories = [],
  submitting,
  onClose,
  onSubmit,
}) {
  const [form] = Form.useForm();

  const watchedPriceType = Form.useWatch('priceType', form) || 'fixed';
  const watchedPrice = Form.useWatch('price', form);
  const watchedPriceMin = Form.useWatch('priceMin', form);
  const watchedPriceMax = Form.useWatch('priceMax', form);
  const watchedPriceText = Form.useWatch('priceText', form);
  const watchedUnit = Form.useWatch('unit', form);

  useEffect(() => {
    if (!open) return;
    if (editTarget) {
      form.setFieldsValue({
        categoryId: String(editTarget.categoryId || defaultCategoryId || ''),
        name: editTarget.name || '',
        priceType: editTarget.priceType || 'fixed',
        price: editTarget.price ?? null,
        priceMin: editTarget.priceMin ?? null,
        priceMax: editTarget.priceMax ?? null,
        priceText: editTarget.priceText || '',
        unit: editTarget.unit || '',
        description: editTarget.description || '',
        order: editTarget.order ?? 1,
        isVisible: !editTarget.isHidden,
      });
    } else {
      const targetCat = categories.find(
        (c) => String(c._id) === String(defaultCategoryId),
      );
      form.setFieldsValue({
        categoryId: defaultCategoryId
          ? String(defaultCategoryId)
          : categories[0]?._id
            ? String(categories[0]._id)
            : undefined,
        name: '',
        priceType: targetCat?.displayStyle === 'surcharge' ? 'custom' : 'fixed',
        price: null,
        priceMin: null,
        priceMax: null,
        priceText: '',
        unit: '',
        description: '',
        order: defaultOrder,
        isVisible: true,
      });
    }
  }, [open, editTarget, defaultCategoryId, defaultOrder, categories, form]);

  const previewPrice = formatMakeupPrice({
    priceType: watchedPriceType,
    price: watchedPrice,
    priceMin: watchedPriceMin,
    priceMax: watchedPriceMax,
    priceText: watchedPriceText,
    unit: watchedUnit,
  });

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      onSubmit({
        categoryId: values.categoryId,
        name: values.name.trim(),
        priceType: values.priceType,
        price: values.priceType === 'fixed' ? Number(values.price) : null,
        priceMin: values.priceType === 'range' ? Number(values.priceMin) : null,
        priceMax: values.priceType === 'range' ? Number(values.priceMax) : null,
        priceText: values.priceType === 'custom' ? (values.priceText || '').trim() : '',
        unit: (values.unit || '').trim(),
        description: (values.description || '').trim(),
        order: Number(values.order ?? 0),
        isHidden: !values.isVisible,
      });
    } catch {
      // Lỗi validate do Form tự hiển thị
    }
  };

  const categoryOptions = categories.map((cat, idx) => ({
    value: String(cat._id),
    label: `${idx + 1}. ${cat.name}`,
  }));

  return (
    <ResponsiveModal
      title={editTarget ? 'Chỉnh sửa dịch vụ Makeup' : 'Thêm dịch vụ Makeup mới'}
      open={open}
      onClose={onClose}
      onSubmit={handleOk}
      submitText={editTarget ? 'Lưu thay đổi' : 'Thêm dịch vụ'}
      submitting={submitting}
      submitButtonId="btn-submit-makeup-service"
      width={680}
    >
      <Form form={form} layout="vertical" requiredMark="optional">
        <Form.Item
          name="categoryId"
          label="Thuộc hạng mục"
          rules={[{ required: true, message: 'Vui lòng chọn hạng mục.' }]}
        >
          <Select
            placeholder="Chọn hạng mục..."
            options={categoryOptions}
            id="select-makeup-service-category"
          />
        </Form.Item>

        <Form.Item
          name="name"
          label="Tên dịch vụ / Tên phụ phí"
          rules={[
            { required: true, message: 'Vui lòng nhập tên dịch vụ.' },
            { whitespace: true, message: 'Tên dịch vụ không được để trống.' },
          ]}
        >
          <Input
            placeholder="VD: Makeup Basic, Bridal Makeup, Take care sau makeup, Phí di chuyển..."
            maxLength={150}
            id="input-makeup-service-name"
          />
        </Form.Item>

        <Form.Item name="priceType" label="Kiểu mức giá">
          <Segmented
            block
            options={PRICE_TYPE_OPTIONS}
            style={{ background: '#F1F5F9', padding: 3 }}
          />
        </Form.Item>

        {watchedPriceType === 'fixed' && (
          <Form.Item
            name="price"
            label="Giá tiền (VNĐ)"
            rules={[{ required: true, message: 'Vui lòng nhập mức giá.' }]}
          >
            <InputNumber
              min={0}
              step={50000}
              formatter={moneyFormatter}
              parser={moneyParser}
              addonAfter="VNĐ"
              placeholder="VD: 600,000"
              style={{ width: '100%' }}
              id="input-makeup-service-price"
            />
          </Form.Item>
        )}

        {watchedPriceType === 'range' && (
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="priceMin"
                label="Giá từ (VNĐ)"
                rules={[{ required: true, message: 'Nhập giá tối thiểu.' }]}
              >
                <InputNumber
                  min={0}
                  step={50000}
                  formatter={moneyFormatter}
                  parser={moneyParser}
                  addonAfter="VNĐ"
                  placeholder="VD: 850,000"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="priceMax"
                label="Đến (VNĐ)"
                dependencies={['priceMin']}
                rules={[
                  { required: true, message: 'Nhập giá tối đa.' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      const min = getFieldValue('priceMin');
                      if (value === null || value === undefined || min === null || min === undefined || value >= min) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Giá tối đa phải >= giá tối thiểu.'));
                    },
                  }),
                ]}
              >
                <InputNumber
                  min={0}
                  step={50000}
                  formatter={moneyFormatter}
                  parser={moneyParser}
                  addonAfter="VNĐ"
                  placeholder="VD: 1,500,000"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>
        )}

        {watchedPriceType === 'custom' && (
          <Form.Item
            name="priceText"
            label="Nội dung giá tùy chỉnh (có thể để trống)"
            extra="Để trống nếu mục phụ phí chỉ hiển thị mô tả bằng chữ (VD: Phí di chuyển)."
          >
            <Input
              placeholder="VD: Liên hệ báo giá, Theo khu vực... (hoặc để trống)"
              maxLength={100}
            />
          </Form.Item>
        )}

        {/* Đơn vị đi kèm + Gợi ý nhanh */}
        <Form.Item
          name="unit"
          label="Đơn vị tính thêm (tùy chọn)"
          style={{ marginBottom: 12 }}
        >
          <Input
            placeholder="Để trống nếu chỉ hiển thị VNĐ (VD: /giờ, /lịch hẹn, /lần)"
            maxLength={40}
          />
        </Form.Item>

        <Flex gap={6} wrap="wrap" align="center" style={{ marginBottom: 16 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Chọn nhanh:
          </Text>
          {UNIT_SUGGESTIONS.map((u) => (
            <Tag
              key={u || '__empty__'}
              color={(watchedUnit || '') === u ? 'blue' : 'default'}
              onClick={() => form.setFieldValue('unit', u)}
              style={{ cursor: 'pointer', margin: 0, borderRadius: 6 }}
            >
              {u || 'Mặc định (VNĐ)'}
            </Tag>
          ))}
        </Flex>

        {/* Xem trước mức giá hiển thị */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: '#F8FAFC',
            border: '1px dashed #CBD5E1',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <Text type="secondary" style={{ fontSize: 12.5 }}>
            Hiển thị trên bảng giá:
          </Text>
          <Text strong style={{ fontSize: 14, color: '#0F172A' }}>
            {previewPrice || 'Không hiển thị giá riêng (chỉ hiện mô tả)'}
          </Text>
        </div>

        <Form.Item
          name="description"
          label="Mô tả chi tiết (mỗi dòng là 1 ý)"
        >
          <Input.TextArea
            rows={3}
            placeholder={'VD:\nMakeup theo layout cơ bản.\nBao gồm tạo kiểu tóc nhẹ nhàng.'}
            maxLength={500}
            id="input-makeup-service-desc"
          />
        </Form.Item>

        <Flex gap={16} align="center" wrap="wrap">
          <Form.Item
            name="order"
            label="Thứ tự trong hạng mục"
            style={{ marginBottom: 0, width: 160 }}
          >
            <InputNumber min={0} max={999} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="isVisible"
            label="Hiển thị cho khách"
            valuePropName="checked"
            style={{ marginBottom: 0 }}
          >
            <Switch checkedChildren="Hiện" unCheckedChildren="Ẩn" />
          </Form.Item>
        </Flex>
      </Form>
    </ResponsiveModal>
  );
}
