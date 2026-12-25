import { useEffect } from 'react';
import { Form, Input } from 'antd';
import ResponsiveModal from '../common/ResponsiveModal';
import { DEFAULT_MAKEUP_META } from '../../utils/makeupPricing';

/**
 * Modal / Drawer chỉnh sửa Lời mở đầu & Lời cảm ơn cuối Bảng giá dịch vụ Makeup.
 */
export default function MakeupMetaFormModal({
  open,
  meta,
  submitting,
  onClose,
  onSubmit,
}) {
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      subtitle: meta?.subtitle ?? DEFAULT_MAKEUP_META.subtitle,
      footerNote: meta?.footerNote ?? DEFAULT_MAKEUP_META.footerNote,
    });
  }, [open, meta, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      onSubmit({
        subtitle: (values.subtitle || '').trim(),
        footerNote: (values.footerNote || '').trim(),
      });
    } catch {
      // Lỗi validate do Form tự hiển thị
    }
  };

  return (
    <ResponsiveModal
      title="Chỉnh sửa lời mở đầu & lời cảm ơn bảng giá"
      open={open}
      onClose={onClose}
      onSubmit={handleOk}
      submitText="Lưu nội dung"
      submitting={submitting}
      submitButtonId="btn-submit-makeup-meta"
      width={640}
    >
      <Form form={form} layout="vertical" requiredMark="optional">
        <Form.Item
          name="subtitle"
          label="Lời mở đầu dưới tiêu đề Bảng giá"
          extra="Hiển thị dưới tiêu đề BẢNG GIÁ DỊCH VỤ MAKEUP trên trang khách hàng."
        >
          <Input.TextArea
            rows={3}
            placeholder={DEFAULT_MAKEUP_META.subtitle}
            maxLength={400}
          />
        </Form.Item>

        <Form.Item
          name="footerNote"
          label="Lời cảm ơn cuối bảng giá"
          extra="Hiển thị ngay bên dưới dòng EMISA MAKEUP STUDIO ở cuối bảng giá."
        >
          <Input.TextArea
            rows={2}
            placeholder={DEFAULT_MAKEUP_META.footerNote}
            maxLength={250}
          />
        </Form.Item>
      </Form>
    </ResponsiveModal>
  );
}
