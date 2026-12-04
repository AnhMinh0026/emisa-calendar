import { useEffect, useState, useMemo } from "react";
import { Typography, Flex, Spin, Image, Grid, ConfigProvider } from "antd";
import { PictureOutlined } from "@ant-design/icons";
import api from "../services/api";
import PublicNavHeader from "../components/schedule/PublicNavHeader";
import LiquidSilkHeroBg from "../components/schedule/LiquidSilkHeroBg";
import KineticMarquee from "../components/schedule/KineticMarquee";
import FloatingContactWidget from "../components/schedule/FloatingContactWidget";
import UserFooter from "../components/schedule/UserFooter";
import "../styles/userTheme.css";

const { Text } = Typography;

const USER_ANTD_THEME = {
  token: {
    colorPrimary: "#59070D",
    colorTextBase: "#59070D",
    colorBgContainer: "#FFFFFF",
    borderRadius: 12,
    fontFamily: '"Be Vietnam Pro", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  },
};

export default function CustomerFeedbackPage() {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  const [feedbacks, setFeedbacks] = useState(
    () => api.getCached("/feedbacks?isPublic=true")?.data ?? [],
  );
  const [publicCampaigns, setPublicCampaigns] = useState(
    () => api.getCached("/campaigns?isPublic=true")?.data ?? [],
  );
  const [contactLinks, setContactLinks] = useState(
    () => api.getCached("/settings/contact_links")?.data?.value ?? null,
  );
  const [loading, setLoading] = useState(
    () => !api.getCached("/feedbacks?isPublic=true"),
  );
  const [selectedCourseId, setSelectedCourseId] = useState("ALL");

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.fetchCached("/feedbacks?isPublic=true"),
      api.fetchCached("/campaigns?isPublic=true").catch(() => ({ data: [] })),
      api
        .fetchCached("/settings/contact_links")
        .catch(() => ({ data: { value: {} } })),
    ])
      .then(([fbRes, campRes, settingsRes]) => {
        if (ignore) return;
        setFeedbacks(fbRes?.data ?? []);
        setPublicCampaigns(campRes?.data ?? []);
        setContactLinks(settingsRes?.data?.value ?? {});
      })
      .catch(() => {
        // Giữ nguyên dữ liệu hiện có nếu mạng chập chờn
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Danh sách Tab Khóa học động theo đúng thứ tự các khóa học đã tạo
  const courseTabs = useMemo(() => {
    const countMap = new Map();
    const titleFallback = new Map();

    feedbacks.forEach((fb) => {
      const c = fb.campaignId;
      if (c?._id) {
        const id = String(c._id);
        countMap.set(id, (countMap.get(id) || 0) + 1);
        if (c.title) titleFallback.set(id, c.title);
      }
    });

    const ordered = [];
    const seen = new Set();

    // Ưu tiên đúng thứ tự khóa học từ /campaigns?isPublic=true
    publicCampaigns.forEach((c) => {
      if (!c?._id) return;
      const id = String(c._id);
      if (countMap.has(id)) {
        ordered.push({
          _id: id,
          title: c.title || titleFallback.get(id) || "",
          count: countMap.get(id),
        });
        seen.add(id);
      }
    });

    // Bổ sung các khóa học khác có ảnh feedback (nếu khóa đó đang ẩn lịch nhưng vẫn có ảnh feedback)
    countMap.forEach((count, id) => {
      if (!seen.has(id) && titleFallback.get(id)) {
        ordered.push({
          _id: id,
          title: titleFallback.get(id),
          count,
        });
      }
    });

    return ordered;
  }, [feedbacks, publicCampaigns]);

  const activeCourseId = useMemo(() => {
    if (selectedCourseId === "ALL") return "ALL";
    return courseTabs.some((c) => c._id === selectedCourseId)
      ? selectedCourseId
      : "ALL";
  }, [selectedCourseId, courseTabs]);

  const visibleFeedbacks = useMemo(() => {
    if (activeCourseId === "ALL") return feedbacks;
    return feedbacks.filter(
      (fb) => String(fb.campaignId?._id ?? "") === activeCourseId,
    );
  }, [feedbacks, activeCourseId]);

  return (
    <ConfigProvider theme={USER_ANTD_THEME}>
      <div className="user-theme">
        <PublicNavHeader activeTab="feedback" />

        {/* Matching Duotone Luxury Hero + 3D Liquid Silk Ribbon */}
        <section
          className="user-hero"
          style={{
            marginTop: isMobile ? -58 : -66,
            paddingTop: isMobile ? 96 : 114,
            paddingBottom: isMobile ? 44 : 60,
            paddingLeft: isMobile ? 18 : 24,
            paddingRight: isMobile ? 18 : 24,
            minHeight: isMobile ? 250 : 320,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <LiquidSilkHeroBg />

          <div className="user-hero-content">
            <span className="user-hero-eyebrow user-reveal user-reveal-delay-1">
              EMISA MAKEUP ACADEMY
            </span>

            <h1
              className="user-hero-title user-reveal user-reveal-delay-2"
              style={{
                fontSize: isMobile
                  ? "clamp(42px, 12vw, 56px)"
                  : "clamp(56px, 6.4vw, 84px)",
              }}
            >
              FEEDBACK
            </h1>

            <p
              className="user-hero-subtitle user-reveal user-reveal-delay-3"
              style={{
                fontSize: isMobile ? 13.5 : 15.5,
                marginTop: isMobile ? 18 : 22,
                marginBottom: 0,
              }}
            >
              Thành phẩm từ các học viên tại EMISA Makeup Academy
            </p>
          </div>
        </section>

        {/* Full-Width Kinetic Marquee */}
        <KineticMarquee />

        {/* Masonry Gallery Section on Seamless Wine Red (#59070D) */}
        <main
          style={{
            position: "relative",
            zIndex: 3,
            maxWidth: 1240,
            margin: "0 auto",
            padding: isMobile ? "28px 16px 32px" : "44px 24px 40px",
            minHeight: "48vh",
          }}
        >
          {/* Thanh Tab phân loại tự động theo các Khóa học đã tạo */}
          {!loading && courseTabs.length > 0 && (
            <div
              className="feedback-filter-bar user-reveal"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: isMobile ? "flex-start" : "center",
                gap: 10,
                overflowX: "auto",
                paddingBottom: 6,
                marginBottom: isMobile ? 22 : 34,
                scrollbarWidth: "none",
                msOverflowStyle: "none",
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedCourseId("ALL")}
                className={`user-feedback-pill ${activeCourseId === "ALL" ? "is-active" : ""}`}
                style={{
                  fontSize: isMobile ? 12.5 : 13,
                }}
              >
                Tất cả ({feedbacks.length})
              </button>

              {courseTabs.map((course) => {
                const isActive = activeCourseId === course._id;
                return (
                  <button
                    key={course._id}
                    type="button"
                    onClick={() => setSelectedCourseId(course._id)}
                    className={`user-feedback-pill ${isActive ? "is-active" : ""}`}
                    style={{
                      fontSize: isMobile ? 12.5 : 13,
                    }}
                  >
                    {course.title} ({course.count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Thư viện ảnh Feedback Masonry */}
          {loading ? (
            <Flex justify="center" style={{ padding: "88px 0" }}>
              <Spin size="large" />
            </Flex>
          ) : visibleFeedbacks.length === 0 ? (
            <div style={{ textAlign: "center", padding: "76px 16px" }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "1px solid var(--cream-line)",
                  color: "var(--cream-main)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  marginBottom: 14,
                }}
              >
                <PictureOutlined />
              </div>
              <Text
                style={{
                  color: "var(--cream-soft)",
                  fontSize: 15,
                  display: "block",
                  fontFamily: "var(--font-body)",
                }}
              >
                Hiện chưa có ảnh feedback nào được chia sẻ.
              </Text>
            </div>
          ) : (
            <div key={activeCourseId} className="user-reveal">
              <Image.PreviewGroup>
                <div className="feedback-masonry-grid">
                  {visibleFeedbacks.map((fb, idx) => {
                    const hasTextMeta = Boolean(
                      fb.studentName?.trim() || fb.caption?.trim(),
                    );

                    return (
                      <article
                        key={fb._id}
                        className="user-feedback-card user-card-stagger"
                        style={{
                          animationDelay: `${Math.min(idx, 10) * 50}ms`,
                        }}
                      >
                        <div
                          style={{
                            width: "100%",
                            background: "rgba(89, 7, 13, 0.08)",
                          }}
                        >
                          <Image
                            src={fb.imageUrl}
                            alt={
                              fb.studentName ||
                              fb.caption ||
                              fb.campaignId?.title ||
                              "Feedback học viên Emisa"
                            }
                            width="100%"
                            style={{
                              width: "100%",
                              height: "auto",
                              display: "block",
                            }}
                            preview={{ mask: null }}
                          />
                        </div>

                        {hasTextMeta && (
                          <div
                            style={{
                              padding: isMobile
                                ? "11px 12px 13px"
                                : "13px 15px 15px",
                            }}
                          >
                            {fb.campaignId?.title && (
                              <div
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  letterSpacing: "0.06em",
                                  textTransform: "uppercase",
                                  color: "var(--red-soft)",
                                  marginBottom: 4,
                                  lineHeight: 1.3,
                                }}
                              >
                                {fb.campaignId.title}
                              </div>
                            )}

                            {fb.studentName?.trim() && (
                              <div
                                style={{
                                  fontSize: isMobile ? 13.5 : 14,
                                  fontWeight: 800,
                                  color: "var(--red-main)",
                                  lineHeight: 1.35,
                                }}
                              >
                                {fb.studentName}
                              </div>
                            )}

                            {fb.caption?.trim() && (
                              <div
                                style={{
                                  fontSize: isMobile ? 12 : 13,
                                  color: "var(--red-soft)",
                                  lineHeight: 1.55,
                                  marginTop: fb.studentName?.trim() ? 4 : 0,
                                }}
                              >
                                {fb.caption}
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </Image.PreviewGroup>
            </div>
          )}
        </main>

        <UserFooter contactLinks={contactLinks} />

        <FloatingContactWidget contactLinks={contactLinks} />
      </div>
    </ConfigProvider>
  );
}
