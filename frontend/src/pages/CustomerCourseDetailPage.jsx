import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Typography, Flex, Spin, Image, Grid, ConfigProvider } from "antd";
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CalendarOutlined,
  FileImageOutlined,
  ZoomInOutlined,
} from "@ant-design/icons";
import api from "../services/api";
import { fmtMoney } from "../utils/formatters";
import PublicNavHeader from "../components/schedule/PublicNavHeader";
import CourseDetailBanner from "../components/schedule/CourseDetailBanner";
import FloatingContactWidget from "../components/schedule/FloatingContactWidget";
import UserFooter from "../components/schedule/UserFooter";
import "../styles/userTheme.css";

const { Text } = Typography;

const USER_ANTD_THEME = {
  token: {
    colorPrimary: "#111217",
    colorTextBase: "#111217",
    colorBgContainer: "#FFFFFF",
    borderRadius: 12,
    fontFamily:
      '"Be Vietnam Pro", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  },
};

export default function CustomerCourseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;
  const isDesktop = Boolean(screens.lg);

  const [publicCampaigns, setPublicCampaigns] = useState(
    () => api.getCached("/campaigns?isPublic=true")?.data ?? [],
  );
  const [contactLinks, setContactLinks] = useState(
    () => api.getCached("/settings/contact_links")?.data?.value ?? null,
  );
  const [loading, setLoading] = useState(
    () => !api.getCached("/campaigns?isPublic=true"),
  );

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, 0);
    }
  }, [id]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.fetchCached("/campaigns?isPublic=true"),
      api
        .fetchCached("/settings/contact_links")
        .catch(() => ({ data: { value: {} } })),
    ])
      .then(([campRes, settingsRes]) => {
        if (ignore) return;
        setPublicCampaigns(campRes?.data ?? []);
        setContactLinks(settingsRes?.data?.value ?? {});
      })
      .catch(() => {
        // Giữ nguyên dữ liệu cache nếu mạng chập chờn
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const campaign = useMemo(
    () =>
      publicCampaigns.find(
        (c) => c && !c.isHidden && String(c._id) === String(id),
      ) ?? null,
    [publicCampaigns, id],
  );

  const detailImages = useMemo(() => {
    if (!campaign || campaign.isDetailHidden) return [];
    return Array.isArray(campaign.detailImages)
      ? campaign.detailImages.filter((img) => Boolean(img?.url?.trim()))
      : [];
  }, [campaign]);

  const handleBackToCourses = useCallback(() => {
    navigate("/");
  }, [navigate]);

  const handleGoToSchedule = useCallback(() => {
    if (!campaign?._id) {
      navigate("/");
      return;
    }
    navigate("/", { state: { selectedCampaignId: campaign._id } });
  }, [navigate, campaign]);

  const hasVisibleContent = Boolean(campaign && detailImages.length > 0);

  const quickSpecs = useMemo(() => {
    if (!campaign) return [];
    return [
      campaign.price != null
        ? { label: "Học phí", value: fmtMoney(campaign.price) }
        : null,
      campaign.totalSessions != null
        ? { label: "Thời lượng", value: `${campaign.totalSessions} buổi` }
        : null,
      campaign.classSize?.trim()
        ? { label: "Quy mô", value: campaign.classSize.trim() }
        : null,
    ].filter(Boolean);
  }, [campaign]);

  return (
    <ConfigProvider theme={USER_ANTD_THEME}>
      <div className="user-theme">
        <PublicNavHeader
          activeTab="schedule"
          isDarkHero={Boolean(campaign && isDesktop)}
          onResetSchedule={handleBackToCourses}
        />

        {/* Banner nền mờ chỉ dùng trên Desktop (>= 992px); Mobile/Tablet tận dụng chính khối Đăng ký ở đầu trang */}
        {campaign && isDesktop && (
          <CourseDetailBanner
            campaign={campaign}
            eyebrowText="CHI TIẾT KHÓA HỌC • EMISA"
            showMetaPills={false}
            onBackToCourses={handleBackToCourses}
          />
        )}

        <main
          className="user-main-canvas is-subpage"
          style={{
            position: "relative",
            zIndex: 3,
            maxWidth: "var(--user-container, 1240px)",
            margin: "0 auto",
            padding: isMobile ? "12px 10px 28px" : isDesktop ? "36px 24px 48px" : "20px 18px 36px",
            minHeight: "52vh",
          }}
        >
          {loading ? (
            <Flex justify="center" style={{ padding: "88px 0" }}>
              <Spin size="large" />
            </Flex>
          ) : !hasVisibleContent ? (
            <div
              className="user-course-detail-empty user-reveal"
              style={{
                maxWidth: 560,
                margin: isMobile ? "32px auto" : "56px auto",
                padding: isMobile ? "32px 20px" : "44px 32px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background: "var(--ice-surface)",
                  border: "1px solid var(--ink-line)",
                  color: "var(--ink-main)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  marginBottom: 14,
                }}
              >
                <FileImageOutlined />
              </div>

              <Text
                strong
                style={{
                  display: "block",
                  fontSize: isMobile ? 16 : 18,
                  color: "var(--ink-main)",
                }}
              >
                Thông tin chi tiết khóa học hiện chưa được hiển thị
              </Text>

              <Text
                style={{
                  display: "block",
                  marginTop: 8,
                  fontSize: 13.5,
                  color: "var(--ink-soft)",
                  lineHeight: 1.6,
                }}
              >
                Nội dung chi tiết khóa học có thể đang được EMISA cập nhật hoặc
                tạm ẩn. Bạn vẫn có thể xem lịch khai giảng mới nhất ngay bên
                dưới.
              </Text>

              <Flex
                justify="center"
                gap={10}
                wrap="wrap"
                style={{ marginTop: 22 }}
              >
                <button
                  type="button"
                  onClick={handleBackToCourses}
                  className="user-cta-btn-secondary"
                  style={{ width: "auto", padding: "0 18px" }}
                >
                  <ArrowLeftOutlined style={{ fontSize: 12 }} />
                  <span>Danh sách khóa học</span>
                </button>

                {campaign && (
                  <button
                    type="button"
                    onClick={handleGoToSchedule}
                    className="user-cta-btn"
                    style={{ padding: "0 18px" }}
                  >
                    <span>Xem lịch khai giảng</span>
                    <ArrowRightOutlined style={{ fontSize: 12 }} />
                  </button>
                )}
              </Flex>
            </div>
          ) : (
            <div className="user-course-detail-shell user-reveal">
              {/* Trên Mobile/Tablet (< 992px): Khối đầu trang tích hợp thay cho Banner (gồm Quay lại, tên khóa, thông số & nút Xem lịch) */}
              {!isDesktop && (
                <section className="user-course-detail-mobile-hero">
                  <div className="user-course-detail-mobile-hero-top">
                    <button
                      type="button"
                      onClick={handleBackToCourses}
                      className="user-course-detail-mobile-back"
                      id="btn-back-to-courses-mobile"
                    >
                      <ArrowLeftOutlined style={{ fontSize: 11.5 }} />
                      <span>Quay lại</span>
                    </button>
                    <span className="user-course-detail-cta-eyebrow" style={{ marginBottom: 0 }}>
                      CHI TIẾT KHÓA HỌC
                    </span>
                  </div>

                  <h1 className="user-course-detail-mobile-hero-title">
                    {campaign.title}
                  </h1>

                  {campaign.description?.trim() && (
                    <p className="user-course-detail-mobile-hero-desc">
                      {campaign.description}
                    </p>
                  )}

                  {quickSpecs.length > 0 && (
                    <div
                      className="user-course-detail-mobile-specs"
                      style={{
                        gridTemplateColumns: `repeat(${quickSpecs.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {quickSpecs.map((spec) => (
                        <div
                          key={spec.label}
                          className="user-course-detail-mobile-spec-cell"
                        >
                          <span className="user-course-detail-mobile-spec-label">
                            {spec.label}
                          </span>
                          <span className="user-course-detail-mobile-spec-value">
                            {spec.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleGoToSchedule}
                    className="user-course-detail-cta-btn is-primary"
                    id="btn-detail-page-mobile-schedule"
                  >
                    <CalendarOutlined />
                    <span>Xem lịch khai giảng</span>
                    <ArrowRightOutlined style={{ fontSize: 12 }} />
                  </button>
                </section>
              )}

              {/* Dòng gợi ý phóng to nằm riêng phía trên để đỉnh ảnh và đỉnh khối CTA ngang bằng nhau */}
              <div className="user-course-detail-hint">
                <ZoomInOutlined style={{ fontSize: 13 }} />
                <span>
                  Chạm vào ảnh để phóng to xem rõ từng mục nội dung khóa học
                </span>
              </div>

              <div className="user-course-detail-layout">
                {/* Cột trái: Ảnh chi tiết khóa học chính */}
                <div className="user-course-detail-main">
                  <Image.PreviewGroup
                    styles={{
                      popup: {
                        mask: {
                          backgroundColor: "rgba(17, 18, 23, 0.8)",
                          backdropFilter: "blur(10px)",
                          WebkitBackdropFilter: "blur(10px)",
                        },
                      },
                    }}
                  >
                    <div className="user-course-detail-gallery">
                      {detailImages.map((img, idx) => (
                        <figure
                          key={`${img.publicId || img.url}-${idx}`}
                          className="user-course-detail-poster"
                        >
                          <Image
                            src={img.url}
                            alt={`${campaign.title} - Thông tin chi tiết ${idx + 1}`}
                            width="100%"
                            style={{
                              width: "100%",
                              height: "auto",
                              display: "block",
                            }}
                            preview={{
                              mask: (
                                <Flex align="center" gap={7}>
                                  <ZoomInOutlined />
                                  <span>Xem phóng to</span>
                                </Flex>
                              ),
                            }}
                          />
                        </figure>
                      ))}
                    </div>
                  </Image.PreviewGroup>
                </div>

                {/* Cột phải (Desktop >= 992px): Khối vuông CTA cố định ngang bằng đỉnh ảnh chính */}
                <aside className="user-course-detail-aside">
                  <div className="user-course-detail-cta-card">
                    <div>
                      <span className="user-course-detail-cta-eyebrow">
                        ĐĂNG KÝ KHÓA HỌC
                      </span>
                      <h2 className="user-course-detail-cta-title">
                        Sẵn sàng tham gia {campaign.title}?
                      </h2>
                      <p className="user-course-detail-cta-sub">
                        Xem lịch khai giảng mới nhất và chọn khung giờ phù hợp
                        với bạn nhé.
                      </p>

                      {quickSpecs.length > 0 && (
                        <div className="user-course-detail-cta-specs">
                          {quickSpecs.map((spec) => (
                            <div
                              key={spec.label}
                              className="user-course-detail-cta-spec-row"
                            >
                              <span className="user-course-detail-cta-spec-label">
                                {spec.label}
                              </span>
                              <span className="user-course-detail-cta-spec-value">
                                {spec.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="user-course-detail-cta-actions">
                      <button
                        type="button"
                        onClick={handleGoToSchedule}
                        className="user-course-detail-cta-btn is-primary"
                        id="btn-detail-page-bottom-schedule"
                      >
                        <CalendarOutlined />
                        <span>Xem lịch khai giảng</span>
                        <ArrowRightOutlined style={{ fontSize: 12 }} />
                      </button>

                      <button
                        type="button"
                        onClick={handleBackToCourses}
                        className="user-course-detail-cta-btn is-outline"
                      >
                        <ArrowLeftOutlined style={{ fontSize: 12 }} />
                        <span>Khóa học khác</span>
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          )}
        </main>

        <UserFooter contactLinks={contactLinks} />

        <FloatingContactWidget contactLinks={contactLinks} />
      </div>
    </ConfigProvider>
  );
}
