import { useEffect, useState, useMemo } from 'react';
import { Form, Input, Button, Typography, Card, Flex, App, Row, Col, Grid } from 'antd';
import {
  FacebookFilled,
  MessageOutlined,
  SaveOutlined,
  LinkOutlined,
  EnvironmentOutlined,
  CompassOutlined,
  CodeOutlined,
  ExportOutlined,
  EyeOutlined,
  CheckCircleFilled,
} from '@ant-design/icons';
import api from '../services/api';

const { Title, Text } = Typography;

const SETTING_KEY = 'contact_links';
const SETTING_URL = `/settings/${SETTING_KEY}`;

/**
 * Trích xuất URL src hợp lệ từ thẻ <iframe ...> của Google Maps hoặc tạo URL embed từ địa chỉ text
 */
function extractMapEmbedSrc(rawEmbed = '', fallbackAddress = '') {
  const trimmed = String(rawEmbed || '').trim();
  if (trimmed) {
    const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
    const candidate = srcMatch ? srcMatch[1].trim() : trimmed;
    if (/^https?:\/\//i.test(candidate)) {
      return candidate;
    }
  }
  const addr = String(fallbackAddress || '').trim();
  if (addr) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(addr)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }
  return '';
}

export default function SettingsPage() {
  const [form] = Form.useForm();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.lg;

  const [initialValues] = useState(() => {
    const cached = api.getCached(SETTING_URL)?.data?.value;
    return {
      facebook: cached?.facebook ?? '',
      zalo: cached?.zalo ?? '',
      address: cached?.address ?? '',
      mapUrl: cached?.mapUrl ?? '',
      mapEmbed: cached?.mapEmbed ?? '',
    };
  });
  const [loading, setLoading] = useState(() => !api.getCached(SETTING_URL));
  const [saving, setSaving] = useState(false);
  const { message } = App.useApp();

  // Theo dõi giá trị form thời gian thực để cập nhật cột Xem trước bên phải
  const watchedFacebook = Form.useWatch('facebook', form);
  const watchedZalo = Form.useWatch('zalo', form);
  const watchedAddress = Form.useWatch('address', form);
  const watchedMapUrl = Form.useWatch('mapUrl', form);
  const watchedMapEmbed = Form.useWatch('mapEmbed', form);

  const hasFB = Boolean(String(watchedFacebook || '').trim());
  const hasZalo = Boolean(String(watchedZalo || '').trim());

  const previewEmbedSrc = useMemo(
    () => extractMapEmbedSrc(watchedMapEmbed, watchedAddress),
    [watchedMapEmbed, watchedAddress],
  );

  const previewJumpUrl = useMemo(() => {
    const custom = String(watchedMapUrl || '').trim();
    if (custom) return custom;
    const addr = String(watchedAddress || '').trim();
    if (addr) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`;
    }
    return '';
  }, [watchedMapUrl, watchedAddress]);

  useEffect(() => {
    let ignore = false;
    const hasCached = !!api.getCached(SETTING_URL);

    api
      .fetchCached(SETTING_URL)
      .then((res) => {
        if (ignore) return;
        const value = res?.data?.value ?? {};
        form.setFieldsValue({
          facebook: value.facebook ?? '',
          zalo: value.zalo ?? '',
          address: value.address ?? '',
          mapUrl: value.mapUrl ?? '',
          mapEmbed: value.mapEmbed ?? '',
        });
      })
      .catch(() => {
        if (!ignore && !hasCached) {
          message.error('Không thể tải cấu hình. Vui lòng thử lại.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [form, message]);

  const handleSave = async () => {
    let values;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    setSaving(true);
    try {
      await api.put(SETTING_URL, {
        value: {
          facebook: values.facebook?.trim() ?? '',
          zalo: values.zalo?.trim() ?? '',
          address: values.address?.trim() ?? '',
          mapUrl: values.mapUrl?.trim() ?? '',
          mapEmbed: values.mapEmbed?.trim() ?? '',
        },
      });
      message.success('Đã lưu cấu hình liên hệ & bản đồ thành công!');
    } catch (err) {
      message.error(err.response?.data?.message || 'Lưu thất bại. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* ── Header trang + Nút Lưu cấu hình đặt sẵn góc phải ── */}
      <Flex
        justify="space-between"
        align={isMobile ? 'flex-start' : 'center'}
        vertical={isMobile}
        gap={12}
        style={{ marginBottom: 20 }}
      >
        <div>
          <Title
            level={4}
            style={{
              margin: 0,
              fontSize: 21,
              fontWeight: 700,
              color: '#0F172A',
              letterSpacing: -0.4,
            }}
          >
            Cấu hình hệ thống
          </Title>
          <Text style={{ fontSize: 13, color: '#64748B', display: 'block', marginTop: 2 }}>
            Quản lý các kênh liên hệ và bản đồ địa chỉ studio hiển thị cho khách hàng
          </Text>
        </div>

        <Button
          type="primary"
          icon={<SaveOutlined />}
          loading={saving}
          disabled={loading}
          onClick={handleSave}
          id="btn-save-settings"
          style={{
            borderRadius: 9,
            height: 38,
            padding: '0 18px',
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(30, 77, 183, 0.2)',
          }}
        >
          Lưu cấu hình
        </Button>
      </Flex>

      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues}
        disabled={loading}
      >
        <Row gutter={[20, 20]} align="top">
          {/* ── CỘT TRÁI: Các khối nhập cấu hình ── */}
          <Col xs={24} lg={14}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Card 1: Kênh liên hệ tư vấn */}
              <Card
                title={
                  <Flex align="center" justify="space-between" gap={8}>
                    <Flex align="center" gap={8}>
                      <LinkOutlined style={{ color: '#1E4DB7' }} />
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>
                        Kênh liên hệ tư vấn
                      </span>
                    </Flex>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: hasFB || hasZalo ? '#15803D' : '#64748B',
                        background: hasFB || hasZalo ? '#ECFDF3' : '#F1F5F9',
                        padding: '2px 9px',
                        borderRadius: 999,
                      }}
                    >
                      {[hasFB && 'Facebook', hasZalo && 'Zalo'].filter(Boolean).length}/2 kênh hoạt động
                    </span>
                  </Flex>
                }
                style={{
                  borderRadius: 14,
                  border: '1px solid #E8EEF5',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.02)',
                }}
              >
                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="facebook"
                      label={
                        <Flex align="center" gap={6}>
                          <FacebookFilled style={{ color: '#1877F2', fontSize: 15 }} />
                          <span style={{ fontWeight: 500 }}>Link Facebook</span>
                        </Flex>
                      }
                      rules={[
                        {
                          type: 'url',
                          message: 'URL cần bắt đầu bằng http:// hoặc https://',
                          warningOnly: true,
                        },
                      ]}
                      style={{ marginBottom: 4 }}
                    >
                      <Input
                        placeholder="https://facebook.com/your-page"
                        prefix={<FacebookFilled style={{ color: '#1877F2' }} />}
                        allowClear
                        id="input-facebook-link"
                        style={{ borderRadius: 8 }}
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={12}>
                    <Form.Item
                      name="zalo"
                      label={
                        <Flex align="center" gap={6}>
                          <MessageOutlined style={{ color: '#0068FF', fontSize: 15 }} />
                          <span style={{ fontWeight: 500 }}>Link Zalo (OA hoặc cá nhân)</span>
                        </Flex>
                      }
                      rules={[
                        {
                          type: 'url',
                          message: 'Vui lòng nhập URL hợp lệ.',
                          warningOnly: true,
                        },
                      ]}
                      style={{ marginBottom: 4 }}
                    >
                      <Input
                        placeholder="https://zalo.me/your-id"
                        prefix={<MessageOutlined style={{ color: '#0068FF' }} />}
                        allowClear
                        id="input-zalo-link"
                        style={{ borderRadius: 8 }}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </Card>

              {/* Card 2: Địa chỉ & Bản đồ Studio */}
              <Card
                title={
                  <Flex align="center" gap={8}>
                    <EnvironmentOutlined style={{ color: '#E11D48' }} />
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>
                      Địa chỉ & Bản đồ Studio
                    </span>
                  </Flex>
                }
                style={{
                  borderRadius: 14,
                  border: '1px solid #E8EEF5',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.02)',
                }}
              >
                <Form.Item
                  name="address"
                  label={
                    <Flex align="center" gap={6}>
                      <EnvironmentOutlined style={{ color: '#E11D48', fontSize: 15 }} />
                      <span style={{ fontWeight: 500 }}>Địa chỉ Studio hiển thị</span>
                    </Flex>
                  }
                  extra="Khi khách hàng bấm vào dòng địa chỉ này, trình duyệt sẽ mở thẳng vị trí trên Google Maps."
                >
                  <Input
                    placeholder="VD: Lầu 2, 123 Nguyễn Huệ, Quận 1, TP.HCM"
                    prefix={<EnvironmentOutlined style={{ color: '#E11D48' }} />}
                    allowClear
                    id="input-studio-address"
                    style={{ borderRadius: 8 }}
                  />
                </Form.Item>

                <Form.Item
                  name="mapUrl"
                  label={
                    <Flex align="center" gap={6}>
                      <CompassOutlined style={{ color: '#1E4DB7', fontSize: 15 }} />
                      <span style={{ fontWeight: 500 }}>Link Google Maps chỉ định ghim (tuỳ chọn)</span>
                    </Flex>
                  }
                  extra="Dán link rút gọn (https://maps.app.goo.gl/...) để chỉ định ghim chính xác. Nếu để trống, hệ thống tự tìm theo Địa chỉ Studio."
                  rules={[
                    {
                      type: 'url',
                      message: 'Vui lòng nhập URL hợp lệ.',
                      warningOnly: true,
                    },
                  ]}
                >
                  <Input
                    placeholder="https://maps.app.goo.gl/..."
                    prefix={<CompassOutlined style={{ color: '#1E4DB7' }} />}
                    allowClear
                    id="input-studio-map-url"
                    style={{ borderRadius: 8 }}
                  />
                </Form.Item>

                <Form.Item
                  name="mapEmbed"
                  label={
                    <Flex align="center" gap={6}>
                      <CodeOutlined style={{ color: '#0F172A', fontSize: 14 }} />
                      <span style={{ fontWeight: 500 }}>
                        Mã nhúng Google Maps (&lt;iframe&gt; hoặc URL Embed — tuỳ chọn)
                      </span>
                    </Flex>
                  }
                  extra="Trên Google Maps bấm Chia sẻ → Nhúng bản đồ → Sao chép HTML rồi dán vào đây. Nếu để trống, hệ thống tự nhúng theo Địa chỉ Studio."
                  style={{ marginBottom: 4 }}
                >
                  <Input.TextArea
                    rows={4}
                    placeholder='<iframe src="https://www.google.com/maps/embed?pb=..." ...></iframe>'
                    allowClear
                    id="input-studio-map-embed"
                    style={{
                      borderRadius: 8,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                      fontSize: 12.5,
                    }}
                  />
                </Form.Item>
              </Card>
            </div>
          </Col>

          {/* ── CỘT PHẢI: Xem trước trực tiếp (Live Preview) bám theo khi cuộn trên Desktop ── */}
          <Col xs={24} lg={10}>
            <div style={!isMobile ? { position: 'sticky', top: 80 } : undefined}>
              <Card
                title={
                  <Flex align="center" justify="space-between" gap={8}>
                    <Flex align="center" gap={8}>
                      <EyeOutlined style={{ color: '#1E4DB7' }} />
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>
                        Xem trước hiển thị khách hàng
                      </span>
                    </Flex>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: '#1E4DB7',
                        background: '#EBF3FE',
                        padding: '2px 8px',
                        borderRadius: 999,
                      }}
                    >
                      Trực tiếp
                    </span>
                  </Flex>
                }
                style={{
                  borderRadius: 14,
                  border: '1px solid #E8EEF5',
                  background: '#FAFBFD',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.02)',
                }}
              >
                {/* Ghi chú vị trí xuất hiện */}
                <div
                  style={{
                    fontSize: 12.5,
                    color: '#64748B',
                    lineHeight: 1.5,
                    marginBottom: 16,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: '#FFFFFF',
                    border: '1px solid #EEF2F6',
                  }}
                >
                  Hiển thị trên trang công khai (<Text code>/</Text>) trong cửa sổ{' '}
                  <strong style={{ color: '#0F172A' }}>Đăng ký lớp học</strong> và{' '}
                  <strong style={{ color: '#0F172A' }}>nút tròn Liên hệ nhanh</strong> ở góc màn hình.
                </div>

                {/* Phần 1: Xem trước nút liên hệ nhanh (bấm kiểm tra link được ngay) */}
                <div style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#64748B',
                      textTransform: 'uppercase',
                      letterSpacing: 0.4,
                      marginBottom: 8,
                    }}
                  >
                    Nút liên hệ tư vấn
                  </div>

                  <Flex gap={10}>
                    <Button
                      type="primary"
                      icon={<FacebookFilled style={{ fontSize: 15 }} />}
                      href={hasFB ? watchedFacebook.trim() : undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      disabled={!hasFB}
                      className="btn-center-content"
                      style={{
                        flex: 1,
                        height: 40,
                        borderRadius: 10,
                        background: hasFB ? '#1877F2' : undefined,
                        borderColor: hasFB ? '#1877F2' : undefined,
                        fontWeight: 600,
                        fontSize: 13.5,
                        boxShadow: 'none',
                      }}
                    >
                      Facebook
                    </Button>

                    <Button
                      type="primary"
                      icon={
                        <img
                          src="/icons8-zalo-48.png"
                          alt="Zalo"
                          style={{
                            width: 17,
                            height: 17,
                            objectFit: 'contain',
                            display: 'block',
                            opacity: hasZalo ? 1 : 0.45,
                            filter: hasZalo ? 'none' : 'grayscale(100%)',
                          }}
                        />
                      }
                      href={hasZalo ? watchedZalo.trim() : undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      disabled={!hasZalo}
                      className="btn-center-content"
                      style={{
                        flex: 1,
                        height: 40,
                        borderRadius: 10,
                        background: hasZalo ? '#0068FF' : undefined,
                        borderColor: hasZalo ? '#0068FF' : undefined,
                        fontWeight: 600,
                        fontSize: 13.5,
                        boxShadow: 'none',
                      }}
                    >
                      Zalo
                    </Button>
                  </Flex>
                </div>

                {/* Phần 2: Xem trước Địa chỉ & Bản đồ */}
                <div>
                  <Flex align="center" justify="space-between" style={{ marginBottom: 8 }}>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: '#64748B',
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                      }}
                    >
                      Địa chỉ & Bản đồ Studio
                    </span>
                    {previewEmbedSrc && (
                      <span
                        style={{
                          fontSize: 11.5,
                          color: '#15803D',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontWeight: 500,
                        }}
                      >
                        <CheckCircleFilled style={{ fontSize: 11 }} />
                        Bản đồ hợp lệ
                      </span>
                    )}
                  </Flex>

                  {watchedAddress?.trim() ? (
                    <a
                      href={previewJumpUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="address-text-link"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: 10,
                        padding: '10px 12px',
                        marginBottom: 12,
                        color: '#0F172A',
                      }}
                    >
                      <Flex align="center" gap={8} style={{ minWidth: 0 }}>
                        <EnvironmentOutlined
                          style={{ color: '#E11D48', fontSize: 16, flexShrink: 0 }}
                        />
                        <span style={{ fontWeight: 600, fontSize: 13.5, lineHeight: 1.4 }}>
                          {watchedAddress.trim()}
                        </span>
                      </Flex>
                      <ExportOutlined style={{ color: '#1E4DB7', fontSize: 13, flexShrink: 0 }} />
                    </a>
                  ) : (
                    <div
                      style={{
                        background: '#FFFFFF',
                        border: '1px dashed #CBD5E1',
                        borderRadius: 10,
                        padding: '12px',
                        marginBottom: 12,
                        fontSize: 12.5,
                        color: '#94A3B8',
                        textAlign: 'center',
                      }}
                    >
                      Chưa nhập địa chỉ Studio
                    </div>
                  )}

                  {previewEmbedSrc ? (
                    <div
                      style={{
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: '1px solid #E2E8F0',
                        height: 270,
                        background: '#EEF2F6',
                      }}
                    >
                      <iframe
                        title="Xem trước bản đồ Studio"
                        src={previewEmbedSrc}
                        width="100%"
                        height="100%"
                        style={{ border: 0, display: 'block' }}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        borderRadius: 12,
                        border: '1px dashed #CBD5E1',
                        height: 180,
                        background: '#FFFFFF',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        color: '#94A3B8',
                        fontSize: 12.5,
                        textAlign: 'center',
                        padding: 16,
                      }}
                    >
                      <EnvironmentOutlined style={{ fontSize: 24, color: '#CBD5E1' }} />
                      <span>Nhập Địa chỉ Studio hoặc dán mã nhúng để xem bản đồ trực tiếp</span>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </Col>
        </Row>
      </Form>
    </>
  );
}
