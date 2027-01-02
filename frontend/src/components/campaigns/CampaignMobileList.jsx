import { memo, useState } from 'react';
import { App, Card, Empty, Button, Dropdown, Pagination, Flex, Switch } from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  MenuOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  FireFilled,
  FileImageOutlined,
} from '@ant-design/icons';
import { T } from '../../constants';
import { fmtMoney } from '../../utils/formatters';

const PAGE_SIZE = 10;

const renderCompactMonthsMobile = (months) => {
  if (!Array.isArray(months) || months.length === 0) return null;

  const sorted = [...months].sort((a, b) => {
    const [mA, yA] = String(a).split('/').map(Number);
    const [mB, yB] = String(b).split('/').map(Number);
    return yA !== yB ? yA - yB : mA - mB;
  });

  const parsed = sorted.map((mk) => {
    const [mm, yyyy] = String(mk).split('/');
    return { raw: mk, mm: mm || mk, yyyy: yyyy || '' };
  });

  const years = [...new Set(parsed.map((p) => p.yyyy).filter(Boolean))];
  const sameYear = years.length === 1;

  return (
    <div
      style={{
        marginTop: 10,
        paddingTop: 9,
        borderTop: '1px solid #F2F2F7',
        fontSize: 12.5,
      }}
    >
      <span style={{ color: '#8E8E93' }}>Lịch khai giảng: </span>
      <span style={{ color: T.black, fontWeight: 600 }}>
        Tháng{' '}
        {parsed.map((item, idx) => (
          <span key={item.raw}>
            {item.mm}
            {!sameYear && item.yyyy ? `/${item.yyyy}` : ''}
            {idx < parsed.length - 1 && (
              <span style={{ color: '#C7C7CC', fontWeight: 400, margin: '0 4px' }}>·</span>
            )}
          </span>
        ))}
      </span>
      {sameYear && years[0] && (
        <span style={{ color: '#8E8E93', fontSize: 12, marginLeft: 3 }}>/{years[0]}</span>
      )}
    </div>
  );
};

const CampaignMobileCard = memo(function CampaignMobileCard({
  record,
  togglingId,
  onToggleHidden,
  onToggleHot,
  onToggleDetailHidden,
  onEdit,
  onManageDetailImages,
  onDelete,
}) {
  const { modal } = App.useApp();
  const detailCount = Array.isArray(record.detailImages)
    ? record.detailImages.length
    : 0;
  const isDetailVisible = !record.isDetailHidden;

  const actionItems = [
    {
      key: 'toggle-hot',
      disabled: togglingId === record._id,
      icon: (
        <FireFilled style={{ color: record.isHot ? '#FF4D4F' : '#94A3B8' }} />
      ),
      label: (
        <span>
          {record.isHot ? 'Tắt nhãn HOT' : 'Gắn nhãn HOT nổi bật'}
        </span>
      ),
      onClick: () => onToggleHot?.(record),
    },
    {
      key: 'toggle-hidden',
      disabled: togglingId === record._id,
      icon: record.isHidden ? (
        <EyeOutlined style={{ color: '#1E4DB7' }} />
      ) : (
        <EyeInvisibleOutlined style={{ color: '#64748B' }} />
      ),
      label: (
        <span id={`btn-toggle-campaign-${record._id}`}>
          {record.isHidden ? 'Hiển thị khóa học' : 'Ẩn khóa học'}
        </span>
      ),
      onClick: () => onToggleHidden(record),
    },
    {
      key: 'detail-images',
      icon: <FileImageOutlined style={{ color: '#1E4DB7' }} />,
      label: (
        <span>
          Ảnh chi tiết khóa ({detailCount})
        </span>
      ),
      onClick: () => onManageDetailImages?.(record),
    },
    {
      key: 'edit',
      icon: <EditOutlined />,
      label: <span id={`btn-edit-campaign-${record._id}`}>Chỉnh sửa khóa học</span>,
      onClick: () => onEdit(record),
    },
    {
      type: 'divider',
    },
    {
      key: 'delete',
      danger: true,
      icon: <DeleteOutlined />,
      label: <span id={`btn-delete-campaign-${record._id}`}>Xóa khóa học</span>,
      onClick: () => {
        modal.confirm({
          title: 'Xác nhận xóa',
          content: `Bạn chắc chắn muốn xóa khóa học "${record.title}"?`,
          okText: 'Xóa',
          okButtonProps: { danger: true },
          cancelText: 'Hủy',
          centered: true,
          onOk: () => onDelete(record),
        });
      },
    },
  ];

  return (
    <div
      className="mobile-campaign-card"
      style={{
        padding: '15px 16px',
        border: '1px solid #ECECEE',
        borderRadius: 12,
        marginBottom: 10,
        backgroundColor: '#FFFFFF',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
        opacity: record.isHidden ? 0.85 : 1,
      }}
    >
      {/* Header: Ảnh bìa (nếu có) + Tiêu đề & Menu Thao tác */}
      <Flex justify="space-between" align="center" gap={10}>
        <Flex align="center" gap={10} style={{ flex: 1, minWidth: 0 }}>
          {record.thumbnailUrl && (
            <img
              src={record.thumbnailUrl}
              alt={record.title}
              style={{
                width: 56,
                height: 40,
                borderRadius: 8,
                objectFit: 'cover',
                flexShrink: 0,
                border: '1px solid #ECECEE',
                background: '#F5F5F7',
              }}
            />
          )}
          <Flex align="center" gap={8} wrap="wrap" style={{ flex: 1, minWidth: 0 }}>
            <span
              style={{
                whiteSpace: 'normal',
                wordWrap: 'break-word',
                fontWeight: 700,
                fontSize: 15,
                color: T.black,
                lineHeight: 1.35,
                letterSpacing: -0.2,
              }}
            >
              {record.title}
            </span>
            {record.isHot && (
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: '#FFFFFF',
                  background: 'linear-gradient(135deg, #FF416C 0%, #FF4B2B 100%)',
                  padding: '1px 7px',
                  borderRadius: 999,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  whiteSpace: 'nowrap',
                }}
              >
                <FireFilled style={{ fontSize: 10 }} />
                HOT
              </span>
            )}
            {record.isHidden && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  color: '#64748B',
                  background: '#F1F5F9',
                  padding: '1px 7px',
                  borderRadius: 6,
                  whiteSpace: 'nowrap',
                }}
              >
                Đang ẩn
              </span>
            )}
          </Flex>
        </Flex>

        <Dropdown
          menu={{ items: actionItems }}
          trigger={['click']}
          placement="bottomRight"
        >
          <Button
            type="text"
            size="small"
            icon={<MenuOutlined style={{ fontSize: 14, color: '#475569' }} />}
            id={`btn-actions-campaign-${record._id}`}
            style={{
              width: 30,
              height: 30,
              borderRadius: 6,
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          />
        </Dropdown>
      </Flex>

      {/* Thông số khóa học: Học phí, Số buổi, Quy mô lớp */}
      {(record.price != null || record.totalSessions != null || record.classSize?.trim()) && (
        <Flex
          align="center"
          gap={8}
          wrap="wrap"
          style={{ marginTop: 10 }}
        >
          {record.price != null && (
            <span
              style={{
                fontWeight: 700,
                fontSize: 14,
                color: T.black,
                letterSpacing: -0.2,
              }}
            >
              {fmtMoney(record.price)}
            </span>
          )}
          {record.totalSessions != null && (
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                color: '#3A3A3C',
                background: '#F5F5F7',
                padding: '2px 8px',
                borderRadius: 6,
              }}
            >
              {record.totalSessions} buổi
            </span>
          )}
          {record.classSize?.trim() && (
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                color: '#3A3A3C',
                background: '#F5F5F7',
                padding: '2px 8px',
                borderRadius: 6,
              }}
            >
              {record.classSize.trim()}
            </span>
          )}
        </Flex>
      )}

      {/* Mô tả */}
      {record.description?.trim() && (
        <div
          style={{
            marginTop: 8,
            color: '#6E6E73',
            fontSize: 13,
            lineHeight: 1.5,
            whiteSpace: 'normal',
            wordWrap: 'break-word',
          }}
        >
          {record.description}
        </div>
      )}

      {/* Nút quản lý nhanh & công tắc Ẩn/Hiện Ảnh chi tiết khóa học trên Mobile */}
      <Flex align="center" justify="space-between" gap={8} style={{ marginTop: 10 }}>
        <Button
          size="small"
          type={detailCount > 0 ? 'primary' : 'dashed'}
          ghost={detailCount > 0}
          icon={<FileImageOutlined />}
          onClick={() => onManageDetailImages?.(record)}
          style={{
            borderRadius: 7,
            fontSize: 12,
            fontWeight: 600,
            opacity: detailCount > 0 && !isDetailVisible ? 0.6 : 1,
          }}
        >
          {detailCount > 0
            ? `${detailCount} ảnh chi tiết${!isDetailVisible ? ' (đang ẩn)' : ''}`
            : 'Thêm ảnh chi tiết khóa'}
        </Button>

        {detailCount > 0 && (
          <Switch
            size="small"
            checked={isDetailVisible}
            loading={togglingId === record._id}
            onChange={() => onToggleDetailHidden?.(record)}
            checkedChildren="Hiện"
            unCheckedChildren="Ẩn"
            style={{
              backgroundColor: isDetailVisible ? '#34C759' : undefined,
            }}
          />
        )}
      </Flex>

      {/* Các tháng học tinh gọn */}
      {renderCompactMonthsMobile(record.months)}
    </div>
  );
});

/**
 * Danh sách thẻ khóa học trên giao diện Mobile (tích hợp phân trang khi dữ liệu lớn)
 */
export default function CampaignMobileList({
  loading,
  campaigns,
  hasActiveFilter,
  togglingId,
  onToggleHidden,
  onToggleHot,
  onToggleDetailHidden,
  onEdit,
  onManageDetailImages,
  onDelete,
}) {
  const [page, setPage] = useState(1);

  if (loading) {
    return <Card loading style={{ borderRadius: 12, marginBottom: 12 }} />;
  }

  if (campaigns.length === 0) {
    return (
      <Empty
        description={
          hasActiveFilter
            ? 'Không tìm thấy kết quả phù hợp.'
            : 'Chưa có khóa học nào. Hãy thêm mới!'
        }
        style={{ padding: '32px 0' }}
      />
    );
  }

  const maxPage = Math.max(1, Math.ceil(campaigns.length / PAGE_SIZE));
  const currentPage = Math.min(page, maxPage);
  const pagedData = campaigns.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {pagedData.map((record) => (
        <CampaignMobileCard
          key={record._id}
          record={record}
          togglingId={togglingId}
          onToggleHidden={onToggleHidden}
          onToggleHot={onToggleHot}
          onToggleDetailHidden={onToggleDetailHidden}
          onEdit={onEdit}
          onManageDetailImages={onManageDetailImages}
          onDelete={onDelete}
        />
      ))}

      {campaigns.length > PAGE_SIZE && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
          <Pagination
            size="small"
            current={currentPage}
            pageSize={PAGE_SIZE}
            total={campaigns.length}
            onChange={setPage}
            showSizeChanger={false}
          />
        </div>
      )}
    </div>
  );
}
