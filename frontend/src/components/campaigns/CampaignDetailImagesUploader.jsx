import { useRef, useState } from 'react';
import { Button, Flex, Image, Spin, Tooltip, Typography, App } from 'antd';
import {
  CloudUploadOutlined,
  DeleteOutlined,
  FileImageOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import api from '../../services/api';

const { Text } = Typography;

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg'];

/**
 * Component dùng chung để Upload / Xem trước / Đổi / Sắp xếp / Xóa
 * ảnh thông tin chi tiết khóa học (PNG, JPG chất lượng cao).
 */
export default function CampaignDetailImagesUploader({
  value = [],
  onChange,
  onUploadingChange,
  compact = false,
}) {
  const { message } = App.useApp();
  const addInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const replaceIndexRef = useRef(null);

  const [uploading, setUploading] = useState(false);

  const setUploadingState = (flag) => {
    setUploading(flag);
    onUploadingChange?.(flag);
  };

  const validateImageFile = (file) => {
    const ext = file.name?.split('.').pop()?.toLowerCase() || '';
    const isValidType =
      ALLOWED_TYPES.includes(file.type?.toLowerCase()) ||
      ['png', 'jpg', 'jpeg'].includes(ext);

    if (!isValidType) {
      message.warning(`"${file.name}" không phải định dạng PNG hoặc JPG.`);
      return false;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      message.warning(`"${file.name}" vượt quá giới hạn 10MB.`);
      return false;
    }

    return true;
  };

  const uploadSingleFile = async (file) => {
    const formData = new FormData();
    formData.append('image', file);

    const res = await api.post('/campaigns/upload-detail-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });

    if (!res.data?.success || !res.data?.data?.url) {
      throw new Error(res.data?.message || 'Tải ảnh thất bại.');
    }

    return {
      url: res.data.data.url,
      publicId: res.data.data.publicId || '',
    };
  };

  const handleAddFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (addInputRef.current) addInputRef.current.value = '';
    if (files.length === 0) return;

    const validFiles = files.filter(validateImageFile).slice(0, 6);
    if (validFiles.length === 0) return;

    setUploadingState(true);
    try {
      const uploaded = [];
      for (const file of validFiles) {
        const item = await uploadSingleFile(file);
        uploaded.push(item);
      }
      const nextList = [...(Array.isArray(value) ? value : []), ...uploaded];
      onChange?.(nextList);
      message.success(
        uploaded.length > 1
          ? `Đã tải lên ${uploaded.length} ảnh chi tiết khóa học!`
          : 'Đã tải ảnh chi tiết khóa học lên Cloudinary!',
      );
    } catch (err) {
      message.error(
        err.message || 'Không thể tải ảnh lên Cloudinary. Vui lòng thử lại.',
      );
    } finally {
      setUploadingState(false);
    }
  };

  const handleReplaceFile = async (e) => {
    const file = e.target.files?.[0];
    if (replaceInputRef.current) replaceInputRef.current.value = '';
    const idx = replaceIndexRef.current;
    replaceIndexRef.current = null;
    if (!file || idx === null || idx === undefined) return;
    if (!validateImageFile(file)) return;

    setUploadingState(true);
    try {
      const uploaded = await uploadSingleFile(file);
      const nextList = [...(Array.isArray(value) ? value : [])];
      nextList[idx] = uploaded;
      onChange?.(nextList);
      message.success('Đã thay ảnh chi tiết khóa học!');
    } catch (err) {
      message.error(err.message || 'Không thể thay ảnh chi tiết.');
    } finally {
      setUploadingState(false);
    }
  };

  const handleRemove = (idx) => {
    const nextList = (Array.isArray(value) ? value : []).filter((_, i) => i !== idx);
    onChange?.(nextList);
  };

  const handleMove = (idx, dir) => {
    const list = [...(Array.isArray(value) ? value : [])];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
    onChange?.(list);
  };

  const images = Array.isArray(value) ? value : [];

  return (
    <div>
      <input
        ref={addInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        multiple
        onChange={handleAddFiles}
        style={{ display: 'none' }}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        onChange={handleReplaceFile}
        style={{ display: 'none' }}
      />

      <Spin spinning={uploading} tip="Đang tải ảnh chi tiết lên Cloudinary...">
        {images.length > 0 && (
          <Image.PreviewGroup>
            <Flex vertical gap={10} style={{ marginBottom: 10 }}>
              {images.map((img, idx) => (
                <div
                  key={`${img.publicId || img.url}-${idx}`}
                  style={{
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    padding: compact ? 8 : 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      width: compact ? 64 : 84,
                      height: compact ? 84 : 108,
                      borderRadius: 8,
                      overflow: 'hidden',
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Image
                      src={img.url}
                      alt={`Ảnh chi tiết ${idx + 1}`}
                      width="100%"
                      height="100%"
                      style={{ objectFit: 'cover', display: 'block' }}
                      preview={{ mask: 'Xem' }}
                    />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Text strong style={{ fontSize: 13, color: '#0F172A', display: 'block' }}>
                      Ảnh thông tin chi tiết #{idx + 1}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 2 }}>
                      Bấm vào ảnh để phóng to kiểm tra độ nét
                    </Text>

                    <Flex gap={6} wrap="wrap" style={{ marginTop: 8 }}>
                      <Button
                        size="small"
                        icon={<SwapOutlined />}
                        disabled={uploading}
                        onClick={() => {
                          replaceIndexRef.current = idx;
                          replaceInputRef.current?.click();
                        }}
                      >
                        Đổi ảnh
                      </Button>

                      {images.length > 1 && (
                        <>
                          <Tooltip title="Đưa lên trên">
                            <Button
                              size="small"
                              icon={<ArrowUpOutlined />}
                              disabled={idx === 0 || uploading}
                              onClick={() => handleMove(idx, -1)}
                            />
                          </Tooltip>
                          <Tooltip title="Đưa xuống dưới">
                            <Button
                              size="small"
                              icon={<ArrowDownOutlined />}
                              disabled={idx === images.length - 1 || uploading}
                              onClick={() => handleMove(idx, 1)}
                            />
                          </Tooltip>
                        </>
                      )}

                      <Button
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        disabled={uploading}
                        onClick={() => handleRemove(idx)}
                      >
                        Xóa
                      </Button>
                    </Flex>
                  </div>
                </div>
              ))}
            </Flex>
          </Image.PreviewGroup>
        )}

        <div
          onClick={() => !uploading && addInputRef.current?.click()}
          style={{
            border: '1.5px dashed #CBD5E1',
            borderRadius: 10,
            background: '#F8FAFC',
            padding: compact ? '11px 14px' : '16px 14px',
            cursor: uploading ? 'wait' : 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <Flex align="center" gap={12}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 9,
                background: '#EFF6FF',
                color: '#1E4DB7',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 17,
                flexShrink: 0,
              }}
            >
              {images.length > 0 ? <CloudUploadOutlined /> : <FileImageOutlined />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#1E293B' }}>
                {images.length > 0
                  ? 'Thêm ảnh chi tiết khác (PNG, JPG)'
                  : 'Bấm để tải ảnh thông tin chi tiết khóa học'}
              </div>
              <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                Hỗ trợ PNG, JPG độ nét cao (tối đa 10MB/ảnh)
              </div>
            </div>
          </Flex>
        </div>
      </Spin>
    </div>
  );
}
