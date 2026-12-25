import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Switch,
  Tag,
  Popconfirm,
  App,
  Typography,
  Tooltip,
  Empty,
  Flex,
  Grid,
  Space,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  FolderAddOutlined,
  SettingOutlined,
  ExportOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import api from '../services/api';
import useDebounce from '../hooks/useDebounce';
import PageHeader from '../components/common/PageHeader';
import MakeupCategoryFormModal from '../components/makeupPricing/MakeupCategoryFormModal';
import MakeupServiceFormModal from '../components/makeupPricing/MakeupServiceFormModal';
import MakeupMetaFormModal from '../components/makeupPricing/MakeupMetaFormModal';
import {
  DEFAULT_MAKEUP_META,
  DISPLAY_STYLE_META,
  toRomanNumeral,
  formatMakeupPrice,
  splitDescriptionLines,
} from '../utils/makeupPricing';

const { Text } = Typography;

export default function MakeupPricingPage() {
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;

  // ── State dữ liệu (SWR Cache) ──────────────────────────────────────────────
  const [categories, setCategories] = useState(
    () => api.getCached('/makeup-services')?.data?.categories ?? [],
  );
  const [meta, setMeta] = useState(() => {
    const cached = api.getCached('/settings/makeup_pricing_meta')?.data?.value;
    return {
      subtitle: cached?.subtitle ?? DEFAULT_MAKEUP_META.subtitle,
      footerNote: cached?.footerNote ?? DEFAULT_MAKEUP_META.footerNote,
    };
  });
  const [loading, setLoading] = useState(() => !api.getCached('/makeup-services'));
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // ── Search ─────────────────────────────────────────────────────────────────
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 200);

  // ── Modals ─────────────────────────────────────────────────────────────────
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editCategory, setEditCategory] = useState(null);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [defaultItemCategoryId, setDefaultItemCategoryId] = useState(null);

  const [metaModalOpen, setMetaModalOpen] = useState(false);

  // ── Fetch dữ liệu ──────────────────────────────────────────────────────────
  const loadData = useCallback(
    async (forceRefresh = false) => {
      try {
        const [pricingRes, metaRes] = await Promise.all([
          api.fetchCached('/makeup-services', { force: forceRefresh }),
          api
            .fetchCached('/settings/makeup_pricing_meta', { force: forceRefresh })
            .catch(() => null),
        ]);
        if (pricingRes?.data?.categories) {
          setCategories(pricingRes.data.categories);
        }
        const metaVal = metaRes?.data?.value;
        if (metaVal) {
          setMeta({
            subtitle:
              metaVal.subtitle !== undefined
                ? metaVal.subtitle
                : DEFAULT_MAKEUP_META.subtitle,
            footerNote:
              metaVal.footerNote !== undefined
                ? metaVal.footerNote
                : DEFAULT_MAKEUP_META.footerNote,
          });
        }
      } catch (err) {
        message.error(err.message || 'Không thể tải bảng giá dịch vụ Makeup.');
      } finally {
        setLoading(false);
      }
    },
    [message],
  );

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.fetchCached('/makeup-services'),
      api.fetchCached('/settings/makeup_pricing_meta').catch(() => null),
    ])
      .then(([pricingRes, metaRes]) => {
        if (ignore) return;
        if (pricingRes?.data?.categories) {
          setCategories(pricingRes.data.categories);
        }
        const metaVal = metaRes?.data?.value;
        if (metaVal) {
          setMeta({
            subtitle:
              metaVal.subtitle !== undefined
                ? metaVal.subtitle
                : DEFAULT_MAKEUP_META.subtitle,
            footerNote:
              metaVal.footerNote !== undefined
                ? metaVal.footerNote
                : DEFAULT_MAKEUP_META.footerNote,
          });
        }
      })
      .catch((err) => {
        if (!ignore) {
          message.error(err.message || 'Không thể tải bảng giá dịch vụ Makeup.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [message]);

  const handleReload = useCallback(() => {
    setLoading(true);
    loadData(true);
  }, [loadData]);

  // ── Thống kê & Lọc tìm kiếm ────────────────────────────────────────────────
  const totalItemsCount = useMemo(
    () => categories.reduce((sum, cat) => sum + (cat.items?.length || 0), 0),
    [categories],
  );

  const filteredCategories = useMemo(() => {
    const kw = debouncedSearch.trim().toLowerCase();
    if (!kw) return categories;

    return categories
      .map((cat) => {
        const catMatches =
          cat.name?.toLowerCase().includes(kw) ||
          cat.note?.toLowerCase().includes(kw);
        if (catMatches) return cat;

        const matchingItems = (cat.items || []).filter(
          (item) =>
            item.name?.toLowerCase().includes(kw) ||
            item.description?.toLowerCase().includes(kw) ||
            formatMakeupPrice(item).toLowerCase().includes(kw),
        );
        return { ...cat, items: matchingItems };
      })
      .filter(
        (cat) =>
          cat.name?.toLowerCase().includes(kw) ||
          cat.note?.toLowerCase().includes(kw) ||
          (cat.items?.length || 0) > 0,
      );
  }, [categories, debouncedSearch]);

  // ── Seed bảng giá mẫu EMISA ────────────────────────────────────────────────
  const handleSeedSample = async (replace = false) => {
    setSeeding(true);
    try {
      const { data } = await api.post('/makeup-services/seed-sample', { replace });
      message.success(data?.message || 'Đã khởi tạo bảng giá mẫu EMISA.');
      if (data?.data?.categories) {
        setCategories(data.data.categories);
      } else {
        await loadData(true);
      }
    } catch (err) {
      message.error(err.message || 'Không thể khởi tạo bảng giá mẫu.');
    } finally {
      setSeeding(false);
    }
  };

  // ── CRUD Hạng mục (Category) ───────────────────────────────────────────────
  const openCreateCategory = () => {
    setEditCategory(null);
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditCategory(cat);
    setCatModalOpen(true);
  };

  const handleSubmitCategory = async (payload) => {
    setSubmitting(true);
    try {
      if (editCategory) {
        await api.put(`/makeup-services/categories/${editCategory._id}`, payload);
        message.success('Đã cập nhật hạng mục.');
      } else {
        await api.post('/makeup-services/categories', payload);
        message.success('Đã thêm hạng mục mới.');
      }
      setCatModalOpen(false);
      setEditCategory(null);
      await loadData(true);
    } catch (err) {
      message.error(err.message || 'Không thể lưu hạng mục.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCategoryHidden = async (cat) => {
    setBusyId(`cat-${cat._id}`);
    try {
      const nextHidden = !cat.isHidden;
      await api.put(`/makeup-services/categories/${cat._id}`, {
        isHidden: nextHidden,
      });
      setCategories((prev) =>
        prev.map((c) => (c._id === cat._id ? { ...c, isHidden: nextHidden } : c)),
      );
      message.success(
        nextHidden
          ? `Đã ẩn hạng mục "${cat.name}".`
          : `Đã hiển thị hạng mục "${cat.name}".`,
      );
    } catch (err) {
      message.error(err.message || 'Không thể cập nhật trạng thái hiển thị.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCategory = async (cat) => {
    setBusyId(`cat-${cat._id}`);
    try {
      const { data } = await api.delete(`/makeup-services/categories/${cat._id}`);
      message.success(data?.message || 'Đã xóa hạng mục.');
      setCategories((prev) => prev.filter((c) => c._id !== cat._id));
    } catch (err) {
      message.error(err.message || 'Không thể xóa hạng mục.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveCategory = async (index, direction) => {
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= categories.length) return;

    const current = categories[index];
    const target = categories[swapIndex];
    const currentOrder = current.order ?? index + 1;
    const targetOrder = target.order ?? swapIndex + 1;
    const nextCurrentOrder = currentOrder === targetOrder ? swapIndex + 1 : targetOrder;
    const nextTargetOrder = currentOrder === targetOrder ? index + 1 : currentOrder;

    setBusyId(`cat-${current._id}`);
    try {
      await Promise.all([
        api.put(`/makeup-services/categories/${current._id}`, {
          order: nextCurrentOrder,
        }),
        api.put(`/makeup-services/categories/${target._id}`, {
          order: nextTargetOrder,
        }),
      ]);
      await loadData(true);
    } catch (err) {
      message.error(err.message || 'Không thể đổi thứ tự hạng mục.');
    } finally {
      setBusyId(null);
    }
  };

  // ── CRUD Dịch vụ (Service Item) ────────────────────────────────────────────
  const openCreateItem = (categoryId = null) => {
    if (categories.length === 0) {
      message.info('Vui lòng tạo ít nhất 1 hạng mục trước khi thêm dịch vụ.');
      openCreateCategory();
      return;
    }
    setEditItem(null);
    setDefaultItemCategoryId(categoryId || categories[0]._id);
    setItemModalOpen(true);
  };

  const openEditItem = (item) => {
    setEditItem(item);
    setDefaultItemCategoryId(item.categoryId);
    setItemModalOpen(true);
  };

  const handleSubmitItem = async (payload) => {
    setSubmitting(true);
    try {
      if (editItem) {
        await api.put(`/makeup-services/items/${editItem._id}`, payload);
        message.success('Đã cập nhật dịch vụ.');
      } else {
        await api.post('/makeup-services/items', payload);
        message.success('Đã thêm dịch vụ mới.');
      }
      setItemModalOpen(false);
      setEditItem(null);
      await loadData(true);
    } catch (err) {
      message.error(err.message || 'Không thể lưu dịch vụ.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleItemHidden = async (catId, item) => {
    setBusyId(`item-${item._id}`);
    try {
      const nextHidden = !item.isHidden;
      await api.put(`/makeup-services/items/${item._id}`, {
        isHidden: nextHidden,
      });
      setCategories((prev) =>
        prev.map((c) =>
          c._id === catId
            ? {
                ...c,
                items: (c.items || []).map((i) =>
                  i._id === item._id ? { ...i, isHidden: nextHidden } : i,
                ),
              }
            : c,
        ),
      );
      message.success(
        nextHidden
          ? `Đã ẩn dịch vụ "${item.name}".`
          : `Đã hiển thị dịch vụ "${item.name}".`,
      );
    } catch (err) {
      message.error(err.message || 'Không thể cập nhật trạng thái dịch vụ.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteItem = async (catId, item) => {
    setBusyId(`item-${item._id}`);
    try {
      const { data } = await api.delete(`/makeup-services/items/${item._id}`);
      message.success(data?.message || 'Đã xóa dịch vụ.');
      setCategories((prev) =>
        prev.map((c) =>
          c._id === catId
            ? { ...c, items: (c.items || []).filter((i) => i._id !== item._id) }
            : c,
        ),
      );
    } catch (err) {
      message.error(err.message || 'Không thể xóa dịch vụ.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveItem = async (cat, index, direction) => {
    const items = cat.items || [];
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= items.length) return;

    const current = items[index];
    const target = items[swapIndex];
    const currentOrder = current.order ?? index + 1;
    const targetOrder = target.order ?? swapIndex + 1;
    const nextCurrentOrder = currentOrder === targetOrder ? swapIndex + 1 : targetOrder;
    const nextTargetOrder = currentOrder === targetOrder ? index + 1 : currentOrder;

    setBusyId(`item-${current._id}`);
    try {
      await Promise.all([
        api.put(`/makeup-services/items/${current._id}`, {
          order: nextCurrentOrder,
        }),
        api.put(`/makeup-services/items/${target._id}`, {
          order: nextTargetOrder,
        }),
      ]);
      await loadData(true);
    } catch (err) {
      message.error(err.message || 'Không thể đổi thứ tự dịch vụ.');
    } finally {
      setBusyId(null);
    }
  };

  // ── Lưu Lời mở đầu & Lời cảm ơn bảng giá ───────────────────────────────────
  const handleSaveMeta = async (payload) => {
    setSubmitting(true);
    try {
      await api.put('/settings/makeup_pricing_meta', { value: payload });
      setMeta(payload);
      setMetaModalOpen(false);
      message.success('Đã lưu lời mở đầu và lời cảm ơn bảng giá.');
    } catch (err) {
      message.error(err.message || 'Không thể lưu nội dung ghi chú bảng giá.');
    } finally {
      setSubmitting(false);
    }
  };

  // Tính thứ tự gợi ý tiếp theo cho Modal tạo mới
  const nextCategoryOrder = useMemo(() => {
    if (categories.length === 0) return 1;
    return Math.max(...categories.map((c) => Number(c.order) || 0)) + 1;
  }, [categories]);

  const nextItemOrder = useMemo(() => {
    const targetCat = categories.find(
      (c) => String(c._id) === String(defaultItemCategoryId),
    );
    const items = targetCat?.items || [];
    if (items.length === 0) return 1;
    return Math.max(...items.map((i) => Number(i.order) || 0)) + 1;
  }, [categories, defaultItemCategoryId]);

  const isSearching = Boolean(debouncedSearch.trim());

  return (
    <>
      <PageHeader
        title="Quản lý Giá Dịch Vụ Makeup"
        subtitle="Quản lý từng hạng mục, dịch vụ makeup lẻ, dịch vụ đi kèm và phụ phí hiển thị trên trang khách hàng."
        badgeText={
          categories.length > 0
            ? `${categories.length} hạng mục · ${totalItemsCount} dịch vụ`
            : null
        }
        loading={loading}
        onReload={handleReload}
        onAdd={() => openCreateItem()}
        addLabel="Thêm dịch vụ"
        addBtnId="btn-add-makeup-service"
      />

      {/* Thanh công cụ phụ: Thêm hạng mục, Cấu hình ghi chú, Xem trang khách & Tìm kiếm */}
      <Flex
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={10}
        style={{
          marginBottom: 18,
          padding: isMobile ? '12px' : '12px 16px',
          background: '#F8FAFC',
          border: '1px solid #E8EEF5',
          borderRadius: 12,
        }}
      >
        <Flex gap={8} wrap="wrap" style={{ flex: isMobile ? '1 1 100%' : '0 1 auto' }}>
          <Button
            icon={<FolderAddOutlined />}
            onClick={openCreateCategory}
            id="btn-add-makeup-category"
            style={{
              borderRadius: 8,
              fontWeight: 600,
              color: '#1E4DB7',
              borderColor: '#BFDBFE',
              background: '#EFF6FF',
            }}
          >
            Thêm hạng mục
          </Button>

          <Button
            icon={<SettingOutlined />}
            onClick={() => setMetaModalOpen(true)}
            id="btn-edit-makeup-meta"
            style={{ borderRadius: 8 }}
          >
            Lời mở đầu &amp; ghi chú
          </Button>

          <Button
            icon={<ExportOutlined />}
            onClick={() => window.open('/makeup-pricing', '_blank')}
            style={{ borderRadius: 8 }}
          >
            Xem trang khách
          </Button>
        </Flex>

        <Input.Search
          placeholder="Tìm hạng mục, dịch vụ, mức giá..."
          allowClear
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{ width: isMobile ? '100%' : 270 }}
          id="search-makeup-pricing"
        />
      </Flex>

      {/* Nội dung danh sách hạng mục & dịch vụ */}
      {loading ? (
        <Flex vertical gap={16}>
          <Card loading style={{ borderRadius: 14 }} />
          <Card loading style={{ borderRadius: 14 }} />
        </Flex>
      ) : categories.length === 0 ? (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E8EEF5',
            borderRadius: 14,
            padding: '52px 20px',
            textAlign: 'center',
          }}
        >
          <Empty
            description={
              <div style={{ maxWidth: 460, margin: '0 auto' }}>
                <Text strong style={{ fontSize: 15, display: 'block', color: '#0F172A' }}>
                  Chưa có bảng giá dịch vụ Makeup nào
                </Text>
                <Text type="secondary" style={{ fontSize: 13, display: 'block', marginTop: 4 }}>
                  Bạn có thể khởi tạo nhanh bảng giá mẫu chuẩn EMISA (gồm 3 hạng mục: Makeup
                  Services, Dịch vụ đi kèm, Phụ phí) hoặc tự thêm hạng mục mới từ đầu.
                </Text>
              </div>
            }
          >
            <Flex justify="center" gap={10} wrap="wrap" style={{ marginTop: 12 }}>
              <Button
                type="primary"
                icon={<ThunderboltOutlined />}
                loading={seeding}
                onClick={() => handleSeedSample(false)}
                id="btn-seed-makeup-sample"
                style={{ borderRadius: 9, fontWeight: 600 }}
              >
                Khởi tạo bảng giá mẫu EMISA
              </Button>
              <Button
                icon={<FolderAddOutlined />}
                onClick={openCreateCategory}
                style={{ borderRadius: 9 }}
              >
                Tự tạo hạng mục mới
              </Button>
            </Flex>
          </Empty>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E8EEF5',
            borderRadius: 14,
            padding: '44px 16px',
            textAlign: 'center',
          }}
        >
          <Empty description="Không tìm thấy hạng mục hoặc dịch vụ nào khớp với từ khóa." />
        </div>
      ) : (
        <Flex vertical gap={18}>
          {filteredCategories.map((cat) => {
            const realIndex = categories.findIndex((c) => c._id === cat._id);
            const roman = toRomanNumeral(realIndex + 1);
            const styleInfo =
              DISPLAY_STYLE_META[cat.displayStyle] || DISPLAY_STYLE_META.list;
            const items = cat.items || [];

            const columns = [
              {
                title: 'STT',
                key: 'stt',
                width: 78,
                align: 'center',
                render: (_v, item, idx) => (
                  <Flex align="center" justify="center" gap={2}>
                    <Text type="secondary" style={{ fontSize: 12.5, minWidth: 18 }}>
                      {idx + 1}
                    </Text>
                    {!isSearching && items.length > 1 && (
                      <Flex vertical gap={0}>
                        <Button
                          type="text"
                          size="small"
                          disabled={idx === 0 || busyId === `item-${item._id}`}
                          icon={<ArrowUpOutlined style={{ fontSize: 10 }} />}
                          onClick={() => handleMoveItem(cat, idx, -1)}
                          style={{ width: 20, height: 16, padding: 0 }}
                        />
                        <Button
                          type="text"
                          size="small"
                          disabled={
                            idx === items.length - 1 || busyId === `item-${item._id}`
                          }
                          icon={<ArrowDownOutlined style={{ fontSize: 10 }} />}
                          onClick={() => handleMoveItem(cat, idx, 1)}
                          style={{ width: 20, height: 16, padding: 0 }}
                        />
                      </Flex>
                    )}
                  </Flex>
                ),
              },
              {
                title: 'Tên dịch vụ & Mô tả',
                dataIndex: 'name',
                key: 'name',
                render: (name, item) => {
                  const lines = splitDescriptionLines(item.description);
                  return (
                    <div style={{ opacity: item.isHidden ? 0.55 : 1 }}>
                      <Text strong style={{ fontSize: 14, color: '#0F172A' }}>
                        {name}
                      </Text>
                      {lines.length > 0 && (
                        <div style={{ marginTop: 3 }}>
                          {lines.map((line, i) => (
                            <div
                              key={i}
                              style={{
                                fontSize: 12.5,
                                color: '#64748B',
                                fontStyle: 'italic',
                                lineHeight: 1.45,
                              }}
                            >
                              {line}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                },
              },
              {
                title: 'Mức giá',
                key: 'price',
                width: 220,
                align: 'right',
                render: (_v, item) => {
                  const formatted = formatMakeupPrice(item);
                  return formatted ? (
                    <Text
                      strong
                      style={{
                        fontSize: 14,
                        color: '#1E4DB7',
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatted}
                    </Text>
                  ) : (
                    <Tag style={{ margin: 0, borderRadius: 6 }}>Theo mô tả</Tag>
                  );
                },
              },
              {
                title: 'Hiển thị',
                key: 'visible',
                width: 96,
                align: 'center',
                render: (_v, item) => (
                  <Switch
                    size="small"
                    checked={!item.isHidden}
                    loading={busyId === `item-${item._id}`}
                    onChange={() => handleToggleItemHidden(cat._id, item)}
                    checkedChildren="Hiện"
                    unCheckedChildren="Ẩn"
                    style={{
                      backgroundColor: !item.isHidden ? '#34C759' : undefined,
                    }}
                  />
                ),
              },
              {
                title: 'Thao tác',
                key: 'actions',
                width: 100,
                align: 'right',
                render: (_v, item) => (
                  <Space size={2}>
                    <Tooltip title="Chỉnh sửa dịch vụ">
                      <Button
                        type="text"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => openEditItem(item)}
                      />
                    </Tooltip>
                    <Popconfirm
                      title="Xóa dịch vụ này?"
                      description={`"${item.name}" sẽ bị xóa khỏi bảng giá.`}
                      onConfirm={() => handleDeleteItem(cat._id, item)}
                      okText="Xóa"
                      okButtonProps={{ danger: true }}
                      cancelText="Hủy"
                      placement="topRight"
                    >
                      <Tooltip title="Xóa dịch vụ">
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                        />
                      </Tooltip>
                    </Popconfirm>
                  </Space>
                ),
              },
            ];

            return (
              <Card
                key={cat._id}
                styles={{
                  header: {
                    background: cat.isHidden ? '#F8FAFC' : '#FFFFFF',
                    borderBottom: '1px solid #EEF2F6',
                    padding: isMobile ? '12px 14px' : '14px 18px',
                  },
                  body: {
                    padding: isMobile ? 12 : 0,
                  },
                }}
                style={{
                  borderRadius: 14,
                  border: '1px solid #E2E8F0',
                  overflow: 'hidden',
                  opacity: cat.isHidden ? 0.78 : 1,
                }}
                title={
                  <Flex align="center" gap={8} wrap="wrap">
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: 28,
                        height: 24,
                        padding: '0 7px',
                        borderRadius: 6,
                        background: '#1E4DB7',
                        color: '#FFFFFF',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {roman}
                    </span>
                    <Text strong style={{ fontSize: isMobile ? 14.5 : 15.5, color: '#0F172A' }}>
                      {cat.name}
                    </Text>
                    <Tag color={styleInfo.tagColor} style={{ margin: 0, borderRadius: 6, fontSize: 11.5 }}>
                      {styleInfo.label}
                    </Tag>
                    <Tag style={{ margin: 0, borderRadius: 999, fontSize: 11.5 }}>
                      {items.length} dịch vụ
                    </Tag>
                    {cat.isHidden && (
                      <Tag color="default" style={{ margin: 0, borderRadius: 6, fontSize: 11.5 }}>
                        Đang ẩn
                      </Tag>
                    )}
                  </Flex>
                }
                extra={
                  <Flex align="center" gap={6} wrap="wrap">
                    {!isSearching && categories.length > 1 && (
                      <>
                        <Tooltip title="Đưa hạng mục lên trên">
                          <Button
                            size="small"
                            icon={<ArrowUpOutlined />}
                            disabled={realIndex <= 0 || busyId === `cat-${cat._id}`}
                            onClick={() => handleMoveCategory(realIndex, -1)}
                          />
                        </Tooltip>
                        <Tooltip title="Đưa hạng mục xuống dưới">
                          <Button
                            size="small"
                            icon={<ArrowDownOutlined />}
                            disabled={
                              realIndex >= categories.length - 1 ||
                              busyId === `cat-${cat._id}`
                            }
                            onClick={() => handleMoveCategory(realIndex, 1)}
                          />
                        </Tooltip>
                      </>
                    )}

                    <Tooltip
                      title={
                        !cat.isHidden
                          ? 'Đang hiển thị hạng mục (Bấm để ẩn)'
                          : 'Đang ẩn hạng mục (Bấm để hiện)'
                      }
                    >
                      <Switch
                        size="small"
                        checked={!cat.isHidden}
                        loading={busyId === `cat-${cat._id}`}
                        onChange={() => handleToggleCategoryHidden(cat)}
                        checkedChildren="Hiện"
                        unCheckedChildren="Ẩn"
                        style={{
                          backgroundColor: !cat.isHidden ? '#34C759' : undefined,
                        }}
                      />
                    </Tooltip>

                    <Button
                      size="small"
                      type="primary"
                      ghost
                      icon={<PlusOutlined />}
                      onClick={() => openCreateItem(cat._id)}
                      style={{ borderRadius: 7, fontWeight: 600 }}
                    >
                      {isMobile ? 'Thêm' : 'Thêm dịch vụ'}
                    </Button>

                    <Tooltip title="Sửa hạng mục">
                      <Button
                        size="small"
                        type="text"
                        icon={<EditOutlined />}
                        onClick={() => openEditCategory(cat)}
                      />
                    </Tooltip>

                    <Popconfirm
                      title="Xóa hạng mục này?"
                      description={
                        items.length > 0
                          ? `Hạng mục "${cat.name}" cùng toàn bộ ${items.length} dịch vụ bên trong sẽ bị xóa.`
                          : `Xác nhận xóa hạng mục "${cat.name}".`
                      }
                      onConfirm={() => handleDeleteCategory(cat)}
                      okText="Xóa"
                      okButtonProps={{ danger: true }}
                      cancelText="Hủy"
                      placement="topRight"
                    >
                      <Tooltip title="Xóa hạng mục">
                        <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                      </Tooltip>
                    </Popconfirm>
                  </Flex>
                }
              >
                {items.length === 0 ? (
                  <div style={{ padding: '26px 16px', textAlign: 'center' }}>
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      Hạng mục này chưa có dịch vụ nào.{' '}
                    </Text>
                    <Button
                      type="link"
                      size="small"
                      onClick={() => openCreateItem(cat._id)}
                      style={{ paddingInline: 4, fontWeight: 600 }}
                    >
                      + Thêm dịch vụ ngay
                    </Button>
                  </div>
                ) : isMobile ? (
                  <Flex vertical gap={10}>
                    {items.map((item, idx) => {
                      const formatted = formatMakeupPrice(item);
                      const lines = splitDescriptionLines(item.description);
                      return (
                        <div
                          key={item._id}
                          style={{
                            border: '1px solid #EEF2F6',
                            borderRadius: 10,
                            padding: '11px 12px',
                            background: item.isHidden ? '#F8FAFC' : '#FFFFFF',
                            opacity: item.isHidden ? 0.72 : 1,
                          }}
                        >
                          <Flex justify="space-between" align="flex-start" gap={8}>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <Text strong style={{ fontSize: 14, color: '#0F172A' }}>
                                {cat.displayStyle === 'numbered' ? `${idx + 1}. ` : ''}
                                {item.name}
                              </Text>
                              {formatted ? (
                                <div
                                  style={{
                                    fontSize: 13.5,
                                    fontWeight: 700,
                                    color: '#1E4DB7',
                                    marginTop: 2,
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {formatted}
                                </div>
                              ) : (
                                <div style={{ marginTop: 3 }}>
                                  <Tag style={{ margin: 0, fontSize: 11 }}>Theo mô tả</Tag>
                                </div>
                              )}
                            </div>

                            <Switch
                              size="small"
                              checked={!item.isHidden}
                              loading={busyId === `item-${item._id}`}
                              onChange={() => handleToggleItemHidden(cat._id, item)}
                              style={{
                                backgroundColor: !item.isHidden ? '#34C759' : undefined,
                              }}
                            />
                          </Flex>

                          {lines.length > 0 && (
                            <div style={{ marginTop: 6 }}>
                              {lines.map((line, i) => (
                                <div
                                  key={i}
                                  style={{
                                    fontSize: 12.5,
                                    color: '#64748B',
                                    fontStyle: 'italic',
                                    lineHeight: 1.45,
                                  }}
                                >
                                  {line}
                                </div>
                              ))}
                            </div>
                          )}

                          <Flex
                            justify="space-between"
                            align="center"
                            style={{
                              marginTop: 10,
                              paddingTop: 8,
                              borderTop: '1px solid #F1F5F9',
                            }}
                          >
                            <Space size={4}>
                              {!isSearching && items.length > 1 && (
                                <>
                                  <Button
                                    size="small"
                                    icon={<ArrowUpOutlined />}
                                    disabled={idx === 0 || busyId === `item-${item._id}`}
                                    onClick={() => handleMoveItem(cat, idx, -1)}
                                  />
                                  <Button
                                    size="small"
                                    icon={<ArrowDownOutlined />}
                                    disabled={
                                      idx === items.length - 1 ||
                                      busyId === `item-${item._id}`
                                    }
                                    onClick={() => handleMoveItem(cat, idx, 1)}
                                  />
                                </>
                              )}
                            </Space>

                            <Space size={4}>
                              <Button
                                size="small"
                                icon={<EditOutlined />}
                                onClick={() => openEditItem(item)}
                              >
                                Sửa
                              </Button>
                              <Popconfirm
                                title="Xóa dịch vụ này?"
                                onConfirm={() => handleDeleteItem(cat._id, item)}
                                okText="Xóa"
                                okButtonProps={{ danger: true }}
                                cancelText="Hủy"
                              >
                                <Button size="small" danger icon={<DeleteOutlined />} />
                              </Popconfirm>
                            </Space>
                          </Flex>
                        </div>
                      );
                    })}
                  </Flex>
                ) : (
                  <Table
                    rowKey="_id"
                    columns={columns}
                    dataSource={items}
                    pagination={false}
                    size="middle"
                  />
                )}

                {cat.note?.trim() && (
                  <div
                    style={{
                      padding: isMobile ? '10px 4px 2px' : '10px 18px',
                      background: isMobile ? 'transparent' : '#FAFCFF',
                      borderTop: '1px solid #EEF2F6',
                      fontSize: 12.5,
                      fontStyle: 'italic',
                      color: '#64748B',
                    }}
                  >
                    Ghi chú cuối hạng mục: {cat.note}
                  </div>
                )}
              </Card>
            );
          })}
        </Flex>
      )}

      {/* Modals */}
      <MakeupCategoryFormModal
        open={catModalOpen}
        editTarget={editCategory}
        defaultOrder={nextCategoryOrder}
        submitting={submitting}
        onClose={() => {
          setCatModalOpen(false);
          setEditCategory(null);
        }}
        onSubmit={handleSubmitCategory}
      />

      <MakeupServiceFormModal
        open={itemModalOpen}
        editTarget={editItem}
        defaultCategoryId={defaultItemCategoryId}
        defaultOrder={nextItemOrder}
        categories={categories}
        submitting={submitting}
        onClose={() => {
          setItemModalOpen(false);
          setEditItem(null);
        }}
        onSubmit={handleSubmitItem}
      />

      <MakeupMetaFormModal
        open={metaModalOpen}
        meta={meta}
        submitting={submitting}
        onClose={() => setMetaModalOpen(false)}
        onSubmit={handleSaveMeta}
      />
    </>
  );
}
