import { useEffect } from 'react';
import { Form, Input, InputNumber, Radio, Switch, Flex, Typography } from 'antd';
import ResponsiveModal from '../common/ResponsiveModal';
import { DISPLAY_STYLE_META } from '../../utils/makeupPricing';

const { Text } = Typography;

/**
 * Modal / Drawer Thêm mới hoặc Chỉnh sửa Hạng mục bảng giá Makeup
 * (VD: "MAKEUP SERVICES", "DỊCH VỤ ĐI KÈM", "PHỤ PHÍ").
 */
export default function MakeupCategoryFormModal({
  open,
  editTarget,
  defaultOrder = 1,
  submitting,
  onClose,
  onSubmit,
}) {
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;
    if (editTarget) {
      form.setFieldsValue({
        name: editTarget.name || '',
        displayStyle: editTarget.displayStyle || 'list',
        note: editTarget.note || '',
        order: editTarget.order ?? 1,
        isVisible: !editTarget.isHidden,
      });
    } else {
      form.setFieldsValue({
        name: '',
        displayStyle: 'list',
        note: '',
        order: defaultOrder,
        isVisible: true,
      });
    }
  }, [open, editTarget, defaultOrder, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      onSubmit({
        name: values.name.trim(),
        displayStyle: values.displayStyle,
        note: (values.note || '').trim(),
        order: Number(values.order ?? 0),
        isHidden: !values.isVisible,
      });
    } catch {
      // Lỗi validate do Form tự hiển thị
    }
  };

  return (
    <ResponsiveModal
      title={editTarget ? 'Chỉnh sửa hạng mục' : 'Thêm hạng mục mới'}
      open={open}
      onClose={onClose}
      onSubmit={handleOk}
      submitText={editTarget ? 'Lưu thay đổi' : 'Thêm hạng mục'}
      submitting={submitting}
      submitButtonId="btn-submit-makeup-category"
      width={680}
    >
      <Form form={form} layout="vertical" requiredMark="optional">
        <Form.Item
          name="name"
          label="Tên hạng mục"
          rules={[
            { required: true, message: 'Vui lòng nhập tên hạng mục.' },
            { whitespace: true, message: 'Tên hạng mục không được chỉ gồm khoảng trắng.' },
          ]}
        >
          <Input
            placeholder="VD: MAKEUP SERVICES, DỊCH VỤ ĐI KÈM, PHỤ PHÍ..."
            maxLength={120}
            id="input-makeup-category-name"
          />
        </Form.Item>

        <Form.Item
          name="displayStyle"
          label="Kiểu trình bày trên bảng giá"
          rules={[{ required: true, message: 'Vui lòng chọn kiểu hiển thị.' }]}
        >
          <Radio.Group style={{ width: '100%' }}>
            <Flex vertical gap={8}>
              {Object.entries(DISPLAY_STYLE_META).map(([value, meta]) => (
                <Radio
                  key={value}
                  value={value}
                  style={{
                    alignItems: 'flex-start',
                    padding: '9px 12px',
                    border: '1px solid #E2E8F0',
                    borderRadius: 10,
                    marginRight: 0,
                    background: '#F8FAFC',
                  }}
                >
                  <div style={{ lineHeight: 1.35 }}>
                    <Text strong style={{ fontSize: 13.5, display: 'block' }}>
                      {meta.label}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {meta.hint}
                    </Text>
                  </div>
                </Radio>
              ))}
            </Flex>
          </Radio.Group>
        </Form.Item>

        <Form.Item
          name="note"
          label="Ghi chú cuối hạng mục (tùy chọn)"
          extra="Hiển thị chữ in nghiêng ngay dưới danh sách dịch vụ của hạng mục này."
        >
          <Input.TextArea
            rows={2}
            placeholder="VD: Take care được tính theo thời gian và lịch trình thực tế."
            maxLength={300}
            id="input-makeup-category-note"
          />
        </Form.Item>

        <Flex gap={16} align="center" wrap="wrap">
          <Form.Item
            name="order"
            label="Thứ tự hiển thị"
            style={{ marginBottom: 0, width: 150 }}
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
