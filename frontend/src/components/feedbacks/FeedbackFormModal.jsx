import { useEffect, useRef, useState } from 'react';
import {
  Form,
  Input,
  Select,
  Button,
  Grid,
  Flex,
  Row,
  Col,
  Switch,
  Typography,
  App,
  Spin,
} from 'antd';
import {
  PictureOutlined,
  CloudUploadOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import api from '../../services/api';
import ResponsiveModal from '../common/ResponsiveModal';

const { Text } = Typography;

/**
 * Modal / Drawer Thêm mới hoặc Chỉnh sửa Feedback học viên
 * Phân loại tự động lấy danh sách Khóa học đã tạo trong hệ thống
 */
export default function FeedbackFormModal({
  open,
  editTarget,
  campaigns = [],
  defaultCampaignId = null,
  submitting,
  onClose,
  onSubmit,
}) {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const fileInputRef = useRef(null);

  const imageUrl = Form.useWatch('imageUrl', form) ?? '';
  const [uploadingImg, setUploadingImg] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editTarget) {
      form.setFieldsValue({
        imageUrl: editTarget.imageUrl ?? '',
        imagePublicId: editTarget.imagePublicId ?? '',
        campaignId: editTarget.campaignId?._id ?? editTarget.campaignId ?? undefined,
        studentName: editTarget.studentName ?? '',
        caption: editTarget.caption ?? '',
        isPublicVisible: !editTarget.isHidden,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        imageUrl: '',
        imagePublicId: '',
        campaignId: defaultCampaignId || undefined,
        studentName: '',
        caption: '',
        isPublicVisible: true,
      });
    }
  }, [open, editTarget, defaultCampaignId, form]);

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
      formData.append('image', file);

      const res = await api.post('/feedbacks/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 45000,
      });

      if (res.data?.success && res.data?.data?.imageUrl) {
        form.setFieldsValue({
          imageUrl: res.data.data.imageUrl,
          imagePublicId: res.data.data.imagePublicId || '',
        });
        message.success('Đã tải ảnh feedback lên Cloudinary!');
      } else {
        message.error(res.data?.message || 'Tải ảnh thất bại.');
      }
    } catch (err) {
      message.error(err.message || 'Không thể tải ảnh lên Cloudinary.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleRemoveImage = () => {
    form.setFieldsValue({
      imageUrl: '',
      imagePublicId: '',
    });
  };

  const handleOk = async () => {
    if (uploadingImg) {
      message.info('Đang tải ảnh lên, vui lòng đợi giây lát...');
      return;
    }
    let values;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    if (!values.imageUrl?.trim()) {
      message.error('Vui lòng tải lên hình ảnh feedback.');
      return;
    }

    onSubmit({
      imageUrl: values.imageUrl.trim(),
      imagePublicId: values.imagePublicId?.trim() ?? '',
      campaignId: values.campaignId || null,
      studentName: values.studentName?.trim() ?? '',
      caption: values.caption?.trim() ?? '',
      isHidden: !values.isPublicVisible,
    });
  };

  return (
    <ResponsiveModal
      title={editTarget ? 'Chỉnh sửa Feedback' : 'Thêm ảnh Feedback mới'}
      open={open}
      onClose={handleClose}
      onSubmit={handleOk}
      submitText={editTarget ? 'Lưu thay đổi' : 'Thêm mới'}
      submitting={submitting || uploadingImg}
      submitButtonId="drawer-btn-submit-feedback"
      width={780}
    >
      <Form
        form={form}
        layout="vertical"
        style={{ marginTop: screens.md ? 8 : 4 }}
      >
        <Form.Item name="imageUrl" hidden>
          <Input />
        </Form.Item>
        <Form.Item name="imagePublicId" hidden>
          <Input />
        </Form.Item>

        <Row gutter={[20, 0]} align="top">
          {/* Cột trái: Upload & Xem trước ảnh Feedback */}
          <Col xs={24} md={12}>
            <Form.Item
              label="Hình ảnh feedback"
              required
              style={{ marginBottom: screens.md ? 4 : 16 }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
                id="input-feedback-image-file"
              />

              {imageUrl ? (
                <div
                  style={{
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: screens.md ? 260 : 220,
                      background: '#F1F5F9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={imageUrl}
                      alt="Feedback preview"
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />
                  </div>
                  <Flex
                    justify="space-between"
                    align="center"
                    gap={8}
                    style={{
                      padding: '8px 12px',
                      background: '#FFFFFF',
                      borderTop: '1px solid #E2E8F0',
                    }}
                  >
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Calendar/Feedback
                    </Text>
                    <Flex gap={6}>
                      <Button
                        size="small"
                        icon={<CloudUploadOutlined />}
                        loading={uploadingImg}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Đổi ảnh
                      </Button>
                      <Button
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        disabled={uploadingImg}
                        onClick={handleRemoveImage}
                      >
                        Xóa
                      </Button>
                    </Flex>
                  </Flex>
                </div>
              ) : (
                <div
                  onClick={() => !uploadingImg && fileInputRef.current?.click()}
                  style={{
                    border: '1.5px dashed #CBD5E1',
                    borderRadius: 12,
                    background: '#F8FAFC',
                    height: screens.md ? 260 : 180,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 20,
                    textAlign: 'center',
                    cursor: uploadingImg ? 'wait' : 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <Spin spinning={uploadingImg} description="Đang tải ảnh lên...">
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 12,
                        background: '#EFF6FF',
                        color: '#2563EB',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 22,
                        marginBottom: 10,
                      }}
                    >
                      <PictureOutlined />
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 13.5, color: '#1E293B' }}>
                      Bấm để chọn ảnh feedback
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                      Ảnh tin nhắn, thành phẩm học viên (Tối đa 8MB)
                    </div>
                  </Spin>
                </div>
              )}
            </Form.Item>
          </Col>

          {/* Cột phải: Chọn Khóa học (Tab phân loại động), Thông tin tùy chọn & Ẩn/Hiện */}
          <Col xs={24} md={12}>
            <Form.Item
              name="campaignId"
              label="Phân loại theo Khóa học (Tab hiển thị)"
              style={{ marginBottom: 14 }}
            >
              <Select
                placeholder="Chọn khóa học đã tạo..."
                allowClear
                showSearch
                optionFilterProp="label"
                options={campaigns.map((c) => ({ value: c._id, label: c.title }))}
                id="select-feedback-campaign"
              />
            </Form.Item>

            <Form.Item
              name="studentName"
              label="Tên học viên (tùy chọn)"
              style={{ marginBottom: 14 }}
            >
              <Input
                placeholder="VD: Chị Minh Anh, Bạn Thảo Vy..."
                maxLength={80}
                id="input-feedback-student-name"
              />
            </Form.Item>

            <Form.Item
              name="caption"
              label="Ghi chú / Trích dẫn ngắn (tùy chọn)"
              style={{ marginBottom: 14 }}
            >
              <Input.TextArea
                autoSize={{ minRows: 3, maxRows: 5 }}
                placeholder="VD: Học xong 4 buổi tự makeup đi tiệc cực ưng..."
                maxLength={250}
                showCount
                id="input-feedback-caption"
              />
            </Form.Item>

            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 10,
                padding: '10px 14px',
              }}
            >
              <Flex justify="space-between" align="center" gap={12}>
                <div>
                  <Text strong style={{ display: 'block', fontSize: 13 }}>
                    Hiển thị trên trang Feedback
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Tắt nếu muốn tạm ẩn khỏi trang khách hàng
                  </Text>
                </div>
                <Form.Item name="isPublicVisible" valuePropName="checked" noStyle>
                  <Switch
                    checkedChildren="Hiện"
                    unCheckedChildren="Ẩn"
                    id="switch-feedback-public"
                  />
                </Form.Item>
              </Flex>
            </div>
          </Col>
        </Row>
      </Form>
    </ResponsiveModal>
  );
}
