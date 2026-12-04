import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  Row,
  Col,
  Card,
  Button,
  Input,
  Select,
  Switch,
  Popconfirm,
  App,
  Typography,
  Tooltip,
  Empty,
  Image,
  Flex,
  Grid,
  Pagination,
  Tabs,
  Tag,
} from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  CloudUploadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import { T } from '../constants';
import useDebounce from '../hooks/useDebounce';
import PageHeader from '../components/common/PageHeader';
import FilterToolbar from '../components/common/FilterToolbar';
import FeedbackFormModal from '../components/feedbacks/FeedbackFormModal';

const { Text } = Typography;

const VISIBILITY_OPTIONS = [
  { value: 'visible', label: 'Đang hiển thị' },
  { value: 'hidden', label: 'Đang ẩn' },
];

const TAB_ALL = '__ALL__';
const TAB_UNASSIGNED = '__UNASSIGNED__';
const PAGE_SIZE = 12;

export default function FeedbackPage() {
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const batchFileInputRef = useRef(null);

  // ── State dữ liệu (SWR Cache) ──────────────────────────────────────────────
  const [feedbacks, setFeedbacks] = useState(
    () => api.getCached('/feedbacks')?.data ?? [],
  );
  const [campaigns, setCampaigns] = useState(
    () => api.getCached('/campaigns')?.data ?? [],
  );
  const [loading, setLoading] = useState(() => !api.getCached('/feedbacks'));
  const [submitting, setSubmitting] = useState(false);
  const [batchUploading, setBatchUploading] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [updatingCourseId, setUpdatingCourseId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  // ── Tab Khóa học đang chọn & bộ lọc phụ ────────────────────────────────────
  const [activeCourseTab, setActiveCourseTab] = useState(TAB_ALL);
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 200);
  const [filterVisibility, setFilterVisibility] = useState(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [page, setPage] = useState(1);

  // ── Fetch dữ liệu ──────────────────────────────────────────────────────────
  const loadData = useCallback(
    async (forceRefresh = false) => {
      try {
        const [feedbacksRes, campaignsRes] = await Promise.all([
          api.fetchCached('/feedbacks', { force: forceRefresh }),
          api.fetchCached('/campaigns', { force: forceRefresh }).catch(() => null),
        ]);
        if (feedbacksRes?.data) setFeedbacks(feedbacksRes.data);
        if (campaignsRes?.data) setCampaigns(campaignsRes.data);
      } catch (err) {
        message.error(err.message || 'Không thể tải danh sách feedback.');
      } finally {
        setLoading(false);
      }
    },
    [message],
  );

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.fetchCached('/feedbacks'),
      api.fetchCached('/campaigns').catch(() => null),
    ])
      .then(([feedbacksRes, campaignsRes]) => {
        if (ignore) return;
        if (feedbacksRes?.data) setFeedbacks(feedbacksRes.data);
        if (campaignsRes?.data) setCampaigns(campaignsRes.data);
      })
      .catch((err) => {
        if (!ignore) message.error(err.message || 'Không thể tải danh sách feedback.');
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

  // ── Đếm số lượng ảnh feedback theo từng Khóa học đã tạo ────────────────────
  const courseStats = useMemo(() => {
    const counts = new Map();
    let unassigned = 0;
    feedbacks.forEach((fb) => {
      const cid = fb.campaignId?._id ?? fb.campaignId;
      if (!cid) {
        unassigned += 1;
      } else {
        const key = String(cid);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    });
    return { counts, unassigned };
  }, [feedbacks]);

  // Danh sách khóa học đầy đủ (từ /campaigns + khóa học còn gắn trên feedback nếu đã lưu trữ)
  const courseList = useMemo(() => {
    const map = new Map();
    campaigns.forEach((c) => {
      if (c?._id) map.set(String(c._id), { _id: String(c._id), title: c.title });
    });
    feedbacks.forEach((fb) => {
      const c = fb.campaignId;
      if (c?._id && !map.has(String(c._id))) {
        map.set(String(c._id), { _id: String(c._id), title: c.title });
      }
    });
    return Array.from(map.values());
  }, [campaigns, feedbacks]);

  const activeCourseObj = useMemo(
    () => courseList.find((c) => c._id === activeCourseTab) ?? null,
    [courseList, activeCourseTab],
  );

  // ── Bộ lọc theo Tab Khóa học + Tìm kiếm / Trạng thái ───────────────────────
  const filteredFeedbacks = useMemo(() => {
    let list = feedbacks;

    if (activeCourseTab === TAB_UNASSIGNED) {
      list = list.filter((fb) => !(fb.campaignId?._id ?? fb.campaignId));
    } else if (activeCourseTab !== TAB_ALL) {
      list = list.filter(
        (fb) => String(fb.campaignId?._id ?? fb.campaignId ?? '') === activeCourseTab,
      );
    }

    if (debouncedSearch.trim()) {
      const kw = debouncedSearch.trim().toLowerCase();
      list = list.filter(
        (fb) =>
          fb.studentName?.toLowerCase().includes(kw) ||
          fb.caption?.toLowerCase().includes(kw) ||
          fb.campaignId?.title?.toLowerCase().includes(kw),
      );
    }

    if (filterVisibility === 'visible') {
      list = list.filter((fb) => !fb.isHidden);
    } else if (filterVisibility === 'hidden') {
      list = list.filter((fb) => Boolean(fb.isHidden));
    }

    return list;
  }, [feedbacks, activeCourseTab, debouncedSearch, filterVisibility]);

  const hasActiveFilter = Boolean(searchText.trim() || filterVisibility);

  const resetFilters = useCallback(() => {
    setSearchText('');
    setFilterVisibility(null);
    setPage(1);
  }, []);

  // ── CRUD Handlers ──────────────────────────────────────────────────────────
  const openCreate = useCallback(() => {
    setEditTarget(null);
    setModalOpen(true);
  }, []);

  const openEdit = useCallback((record) => {
    setEditTarget(record);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditTarget(null);
  }, []);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (editTarget) {
        const { data } = await api.put(`/feedbacks/${editTarget._id}`, payload);
        message.success('Đã cập nhật feedback.');
        if (data?.data?._id) {
          setFeedbacks((prev) =>
            prev.map((item) => (item._id === editTarget._id ? data.data : item)),
          );
        } else {
          loadData(true);
        }
      } else {
        const { data } = await api.post('/feedbacks', payload);
        message.success('Đã thêm ảnh feedback mới.');
        if (data?.data?._id) {
          setFeedbacks((prev) => [data.data, ...prev]);
        } else {
          loadData(true);
        }
      }
      closeModal();
    } catch (err) {
      message.error(err.message || 'Không thể lưu feedback. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  // Đổi nhanh khóa học trực tiếp ngay trên thẻ ảnh (1 click)
  const handleQuickCourseChange = useCallback(
    async (record, nextCampaignId) => {
      const normalized = nextCampaignId || null;
      setUpdatingCourseId(record._id);
      try {
        const { data } = await api.put(`/feedbacks/${record._id}`, {
          campaignId: normalized,
        });
        setFeedbacks((prev) =>
          prev.map((item) =>
            item._id === record._id
              ? data?.data?._id
                ? data.data
                : { ...item, campaignId: normalized }
              : item,
          ),
        );
        const courseTitle = courseList.find((c) => c._id === normalized)?.title;
        message.success(
          courseTitle
            ? `Đã chuyển ảnh vào "${courseTitle}".`
            : 'Đã gỡ liên kết khóa học.',
        );
      } catch (err) {
        message.error(err.message || 'Không thể cập nhật khóa học.');
      } finally {
        setUpdatingCourseId(null);
      }
    },
    [courseList, message],
  );

  const handleToggleHidden = useCallback(
    async (record) => {
      const newHidden = !record.isHidden;
      setTogglingId(record._id);
      try {
        const { data } = await api.put(`/feedbacks/${record._id}`, {
          isHidden: newHidden,
        });
        message.success(
          newHidden ? 'Đã ẩn ảnh feedback khỏi trang khách hàng.' : 'Đã hiển thị ảnh feedback.',
        );
        setFeedbacks((prev) =>
          prev.map((item) =>
            item._id === record._id
              ? data?.data?._id
                ? data.data
                : { ...item, isHidden: newHidden }
              : item,
          ),
        );
      } catch (err) {
        message.error(err.message || 'Không thể cập nhật trạng thái hiển thị.');
      } finally {
        setTogglingId(null);
      }
    },
    [message],
  );

  const handleDelete = useCallback(
    async (record) => {
      try {
        await api.delete(`/feedbacks/${record._id}`);
        message.success('Đã xóa ảnh feedback.');
        setFeedbacks((prev) => prev.filter((item) => item._id !== record._id));
      } catch (err) {
        message.error(err.message || 'Không thể xóa feedback.');
      }
    },
    [message],
  );

  // ── Tải nhanh nhiều ảnh cùng lúc (tự động gắn đúng Khóa học của Tab đang mở) ─
  const targetUploadCampaignId =
    activeCourseTab !== TAB_ALL && activeCourseTab !== TAB_UNASSIGNED
      ? activeCourseTab
      : null;

  const handleBatchUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (batchFileInputRef.current) {
      batchFileInputRef.current.value = '';
    }
    if (files.length === 0) return;

    const validFiles = files.filter(
      (f) => f.type.startsWith('image/') && f.size <= 8 * 1024 * 1024,
    );
    if (validFiles.length === 0) {
      message.warning('Chỉ hỗ trợ file ảnh dung lượng tối đa 8MB.');
      return;
    }

    const limitedFiles = validFiles.slice(0, 10);
    if (validFiles.length > 10) {
      message.info('Hệ thống tải tối đa 10 ảnh mỗi lượt.');
    }

    setBatchUploading(true);
    let successCount = 0;
    const newlyCreated = [];

    try {
      for (const file of limitedFiles) {
        const formData = new FormData();
        formData.append('image', file);
        const uploadRes = await api.post('/feedbacks/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 45000,
        });

        if (uploadRes.data?.success && uploadRes.data?.data?.imageUrl) {
          const createRes = await api.post('/feedbacks', {
            imageUrl: uploadRes.data.data.imageUrl,
            imagePublicId: uploadRes.data.data.imagePublicId || '',
            campaignId: targetUploadCampaignId,
            isHidden: false,
          });
          if (createRes.data?.data) {
            newlyCreated.push(createRes.data.data);
            successCount += 1;
          }
        }
      }

      if (newlyCreated.length > 0) {
        setFeedbacks((prev) => [...newlyCreated.reverse(), ...prev]);
        message.success(
          activeCourseObj
            ? `Đã tải ${successCount} ảnh vào "${activeCourseObj.title}"!`
            : `Đã tải lên thành công ${successCount} ảnh feedback!`,
        );
      } else {
        message.error('Không thể tải ảnh lên. Vui lòng kiểm tra cấu hình Cloudinary.');
      }
    } catch (err) {
      if (newlyCreated.length > 0) {
        setFeedbacks((prev) => [...newlyCreated.reverse(), ...prev]);
        message.warning(`Đã tải được ${successCount}/${limitedFiles.length} ảnh trước khi gặp lỗi.`);
      } else {
        message.error(err.message || 'Tải nhanh nhiều ảnh thất bại.');
      }
    } finally {
      setBatchUploading(false);
    }
  };

  const visibleCount = useMemo(
    () => feedbacks.filter((f) => !f.isHidden).length,
    [feedbacks],
  );

  // Tab động theo toàn bộ Khóa học đã tạo trong hệ thống
  const tabItems = useMemo(() => {
    const items = [
      {
        key: TAB_ALL,
        label: (
          <Flex align="center" gap={6}>
            <span>Tất cả</span>
            <Tag style={{ margin: 0, borderRadius: 999, fontSize: 11 }}>
              {feedbacks.length}
            </Tag>
          </Flex>
        ),
      },
      ...courseList.map((course) => {
        const count = courseStats.counts.get(course._id) || 0;
        return {
          key: course._id,
          label: (
            <Flex align="center" gap={6}>
              <span>{course.title}</span>
              <Tag
                color={activeCourseTab === course._id ? 'blue' : undefined}
                style={{ margin: 0, borderRadius: 999, fontSize: 11 }}
              >
                {count}
              </Tag>
            </Flex>
          ),
        };
      }),
    ];

    if (courseStats.unassigned > 0) {
      items.push({
        key: TAB_UNASSIGNED,
        label: (
          <Flex align="center" gap={6}>
            <span>Chưa gắn khóa học</span>
            <Tag color="orange" style={{ margin: 0, borderRadius: 999, fontSize: 11 }}>
              {courseStats.unassigned}
            </Tag>
          </Flex>
        ),
      });
    }

    return items;
  }, [feedbacks.length, courseList, courseStats, activeCourseTab]);

  const courseSelectOptions = useMemo(
    () => courseList.map((c) => ({ value: c._id, label: c.title })),
    [courseList],
  );

  const maxPage = Math.max(1, Math.ceil(filteredFeedbacks.length / PAGE_SIZE));
  const currentPage = Math.min(page, maxPage);
  const pagedFeedbacks = filteredFeedbacks.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <>
      <input
        ref={batchFileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleBatchUpload}
        style={{ display: 'none' }}
        id="input-batch-feedback-files"
      />

      <PageHeader
        title="Quản lý Feedback"
        badgeText={
          feedbacks.length > 0
            ? `${feedbacks.length} ảnh · ${visibleCount} đang hiện`
            : null
        }
        loading={loading}
        onReload={handleReload}
        isFilterOpen={isFilterOpen}
        onToggleFilter={() => setIsFilterOpen((prev) => !prev)}
        hasActiveFilter={hasActiveFilter}
        filterBtnId="btn-toggle-filter-feedback"
        onAdd={openCreate}
        addLabel="Thêm Feedback"
        addBtnId="btn-add-feedback"
      />

      {/* Thanh Tab động lấy trực tiếp từ các Khóa học đã tạo */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #ECECEE',
          borderRadius: 12,
          padding: screens.md ? '4px 16px 0' : '4px 12px 0',
          marginBottom: 14,
        }}
      >
        <Tabs
          activeKey={activeCourseTab}
          onChange={(key) => {
            setActiveCourseTab(key);
            setPage(1);
          }}
          items={tabItems}
          style={{ marginBottom: 0 }}
          tabBarStyle={{ marginBottom: 0 }}
        />
      </div>

      {/* Thanh tải nhanh nhiều ảnh (tự động gắn vào Tab Khóa học đang chọn) */}
      <Flex
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={10}
        style={{ marginBottom: 14 }}
      >
        <Text type="secondary" style={{ fontSize: 13 }}>
          {activeCourseObj ? (
            <>
              Đang xem tab <strong>{activeCourseObj.title}</strong> — Ảnh tải lên sẽ tự động gắn
              vào khóa học này
            </>
          ) : (
            'Chọn một tab khóa học ở trên để tải ảnh trực tiếp vào khóa đó, hoặc đổi khóa học nhanh ngay trên từng ảnh'
          )}
        </Text>

        <Button
          icon={<CloudUploadOutlined />}
          loading={batchUploading}
          onClick={() => batchFileInputRef.current?.click()}
          style={{
            borderRadius: 8,
            fontWeight: 600,
            fontSize: 13,
            color: '#1E4DB7',
            borderColor: '#BFDBFE',
            background: '#EFF6FF',
          }}
          id="btn-batch-upload-feedback"
        >
          {batchUploading
            ? 'Đang tải nhiều ảnh...'
            : activeCourseObj
              ? `Tải nhanh vào "${activeCourseObj.title}"`
              : 'Tải nhanh nhiều ảnh'}
        </Button>
      </Flex>

      <FilterToolbar
        isOpen={isFilterOpen}
        hasActiveFilter={hasActiveFilter}
        filteredCount={filteredFeedbacks.length}
        totalCount={feedbacks.length}
        unitLabel="ảnh"
        onReset={resetFilters}
      >
        <Col xs={24} sm={12} md={8}>
          <Input.Search
            placeholder="Tìm theo tên học viên, ghi chú, khóa học..."
            allowClear
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setPage(1);
            }}
            style={{ width: '100%' }}
            id="search-feedback"
          />
        </Col>

        <Col xs={24} sm={12} md={5}>
          <Select
            placeholder="Trạng thái hiển thị"
            allowClear
            value={filterVisibility}
            onChange={(val) => {
              setFilterVisibility(val ?? null);
              setPage(1);
            }}
            options={VISIBILITY_OPTIONS}
            style={{ width: '100%' }}
            id="filter-feedback-visibility"
          />
        </Col>
      </FilterToolbar>

      {/* Lưới ảnh Feedback */}
      {loading ? (
        <Row gutter={[16, 16]}>
          {[1, 2, 3, 4].map((n) => (
            <Col key={n} xs={24} sm={12} md={8} xl={6}>
              <Card loading style={{ borderRadius: 12 }} />
            </Col>
          ))}
        </Row>
      ) : filteredFeedbacks.length === 0 ? (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #ECECEE',
            borderRadius: 12,
            padding: '48px 16px',
            textAlign: 'center',
          }}
        >
          <Empty
            description={
              hasActiveFilter
                ? 'Không tìm thấy ảnh feedback nào phù hợp với bộ lọc.'
                : activeCourseObj
                  ? `Khóa "${activeCourseObj.title}" chưa có ảnh feedback nào. Hãy bấm "Tải nhanh" hoặc "Thêm Feedback"!`
                  : 'Chưa có ảnh feedback nào. Hãy bấm "Thêm Feedback" hoặc "Tải nhanh nhiều ảnh"!'
            }
          />
        </div>
      ) : (
        <>
          <Image.PreviewGroup>
            <Row gutter={[16, 16]}>
              {pagedFeedbacks.map((item) => {
                const currentCourseId = item.campaignId?._id ?? item.campaignId ?? undefined;
                return (
                  <Col key={item._id} xs={24} sm={12} md={8} xl={6}>
                    <div
                      style={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        background: '#FFFFFF',
                        border: '1px solid #ECECEE',
                        borderRadius: 14,
                        overflow: 'hidden',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
                        opacity: item.isHidden ? 0.72 : 1,
                        transition: 'opacity 0.2s ease, box-shadow 0.2s ease',
                      }}
                    >
                      {/* Ảnh Feedback */}
                      <div
                        style={{
                          position: 'relative',
                          width: '100%',
                          height: screens.md ? 220 : 210,
                          background: '#F4F6FA',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Image
                          src={item.imageUrl}
                          alt={item.studentName || 'Feedback học viên'}
                          width="100%"
                          height={screens.md ? 220 : 210}
                          style={{ objectFit: 'cover', display: 'block' }}
                          preview={{ mask: 'Xem ảnh gốc' }}
                        />

                        {item.isHidden && (
                          <span
                            style={{
                              position: 'absolute',
                              top: 10,
                              left: 10,
                              pointerEvents: 'none',
                              fontSize: 11,
                              fontWeight: 600,
                              color: '#FFFFFF',
                              background: 'rgba(15, 23, 42, 0.72)',
                              backdropFilter: 'blur(6px)',
                              padding: '2px 9px',
                              borderRadius: 999,
                            }}
                          >
                            Đang ẩn
                          </span>
                        )}
                      </div>

                      {/* Thông tin kèm theo + Đổi nhanh Khóa học ngay trên thẻ */}
                      <div
                        style={{
                          padding: '12px 14px',
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div>
                          <Flex align="center" justify="space-between" gap={8} style={{ marginBottom: 6 }}>
                            <Select
                              size="small"
                              placeholder="Chọn khóa học..."
                              allowClear
                              showSearch
                              optionFilterProp="label"
                              loading={updatingCourseId === item._id}
                              value={currentCourseId ? String(currentCourseId) : undefined}
                              onChange={(val) => handleQuickCourseChange(item, val ?? null)}
                              options={courseSelectOptions}
                              style={{ flex: 1, minWidth: 0 }}
                            />
                            <span style={{ fontSize: 11, color: '#94A3B8', flexShrink: 0 }}>
                              {item.createdAt ? dayjs(item.createdAt).format('DD/MM/YY') : ''}
                            </span>
                          </Flex>

                          {item.studentName?.trim() && (
                            <Text
                              strong
                              style={{
                                display: 'block',
                                fontSize: 13.5,
                                color: T.black,
                                marginTop: 4,
                              }}
                            >
                              {item.studentName}
                            </Text>
                          )}

                          {item.caption?.trim() ? (
                            <Text
                              style={{
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                                color: '#64748B',
                                fontSize: 12.5,
                                lineHeight: 1.45,
                                marginTop: 3,
                              }}
                            >
                              {item.caption}
                            </Text>
                          ) : (
                            !item.studentName?.trim() && (
                              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 2 }}>
                                Chỉ hiển thị hình ảnh
                              </Text>
                            )
                          )}
                        </div>

                        {/* Thanh công cụ: Switch Hiện/Ẩn + Sửa + Xóa */}
                        <Flex
                          justify="space-between"
                          align="center"
                          style={{
                            paddingTop: 10,
                            borderTop: '1px solid #F1F5F9',
                          }}
                        >
                          <Tooltip
                            title={
                              !item.isHidden
                                ? 'Đang hiện trên trang khách (Bấm để ẩn)'
                                : 'Đang ẩn khỏi trang khách (Bấm để hiện)'
                            }
                          >
                            <Switch
                              size="small"
                              checked={!item.isHidden}
                              loading={togglingId === item._id}
                              onChange={() => handleToggleHidden(item)}
                              checkedChildren="Hiện"
                              unCheckedChildren="Ẩn"
                              style={{
                                backgroundColor: !item.isHidden ? '#34C759' : undefined,
                              }}
                            />
                          </Tooltip>

                          <Flex gap={4}>
                            <Tooltip title="Chỉnh sửa">
                              <Button
                                type="text"
                                size="small"
                                icon={<EditOutlined />}
                                onClick={() => openEdit(item)}
                                id={`btn-edit-feedback-${item._id}`}
                              />
                            </Tooltip>
                            <Popconfirm
                              title="Xóa ảnh feedback"
                              description="Ảnh này sẽ bị xóa khỏi hệ thống và Cloudinary. Tiếp tục?"
                              onConfirm={() => handleDelete(item)}
                              okText="Xóa"
                              okButtonProps={{ danger: true }}
                              cancelText="Hủy"
                              placement="topRight"
                            >
                              <Tooltip title="Xóa">
                                <Button
                                  type="text"
                                  size="small"
                                  danger
                                  icon={<DeleteOutlined />}
                                  id={`btn-delete-feedback-${item._id}`}
                                />
                              </Tooltip>
                            </Popconfirm>
                          </Flex>
                        </Flex>
                      </div>
                    </div>
                  </Col>
                );
              })}
            </Row>
          </Image.PreviewGroup>

          {filteredFeedbacks.length > PAGE_SIZE && (
            <Flex justify="center" style={{ marginTop: 22 }}>
              <Pagination
                current={currentPage}
                pageSize={PAGE_SIZE}
                total={filteredFeedbacks.length}
                onChange={(p) => {
                  setPage(p);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                showSizeChanger={false}
              />
            </Flex>
          )}
        </>
      )}

      <FeedbackFormModal
        open={modalOpen}
        editTarget={editTarget}
        campaigns={courseList}
        defaultCampaignId={targetUploadCampaignId}
        submitting={submitting}
        onClose={closeModal}
        onSubmit={handleSubmit}
      />
    </>
  );
}
