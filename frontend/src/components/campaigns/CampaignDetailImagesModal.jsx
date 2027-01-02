import { useState } from 'react';
import { Flex, Switch, Typography, App } from 'antd';
import ResponsiveModal from '../common/ResponsiveModal';
import CampaignDetailImagesUploader from './CampaignDetailImagesUploader';

const { Text } = Typography;

/**
 * Modal quản lý nhanh (CRUD + Ẩn/Hiện) ảnh thông tin chi tiết của 1 khóa học ngay từ trang Quản lý Khóa học.
 */
export default function CampaignDetailImagesModal({
  open,
  campaign,
  submitting,
  onClose,
  onSave,
}) {
  const { message } = App.useApp();
  const [images, setImages] = useState(() =>
    Array.isArray(campaign?.detailImages) ? campaign.detailImages : [],
  );
  const [isDetailVisible, setIsDetailVisible] = useState(
    () => !campaign?.isDetailHidden,
  );
  const [uploading, setUploading] = useState(false);

  const handleSubmit = () => {
    if (uploading) {
      message.info('Đang tải ảnh lên, vui lòng đợi giây lát...');
      return;
    }
    onSave?.(campaign, {
      detailImages: images,
      isDetailHidden: !isDetailVisible,
    });
  };

  return (
    <ResponsiveModal
      title="Thông tin chi tiết khóa học"
      open={open}
      onClose={onClose}
      onSubmit={handleSubmit}
      submitText="Lưu thay đổi"
      submitting={submitting || uploading}
      submitButtonId="btn-save-campaign-detail-images"
      width={600}
    >
      {campaign && (
        <div>
          <div
            style={{
              marginBottom: 14,
              padding: '10px 12px',
              borderRadius: 10,
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
            }}
          >
            <Flex justify="space-between" align="center" gap={12}>
              <div style={{ minWidth: 0 }}>
                <Text strong style={{ fontSize: 14, color: '#0F172A', display: 'block' }}>
                  {campaign.title}
                </Text>
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 2 }}>
                  Nếu tắt hoặc chưa có ảnh, nút &ldquo;Chi tiết khóa&rdquo; sẽ tự ẩn trên trang khách.
                </Text>
              </div>
              <Switch
                checked={isDetailVisible}
                onChange={setIsDetailVisible}
                checkedChildren="Hiện"
                unCheckedChildren="Ẩn"
                style={{
                  flexShrink: 0,
                  backgroundColor: isDetailVisible ? '#34C759' : undefined,
                }}
                id="switch-modal-detail-visible"
              />
            </Flex>
          </div>

          <CampaignDetailImagesUploader
            value={images}
            onChange={setImages}
            onUploadingChange={setUploading}
          />
        </div>
      )}
    </ResponsiveModal>
  );
}
