import { useEffect, useState, useMemo } from "react";
import { Typography, Flex, Spin, Image, Grid } from "antd";
import api from "../services/api";
import { T } from "../constants";
import PublicNavHeader from "../components/schedule/PublicNavHeader";
import FloatingContactWidget from "../components/schedule/FloatingContactWidget";

const { Text } = Typography;

export default function CustomerFeedbackPage() {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  const [feedbacks, setFeedbacks] = useState(
    () => api.getCached("/feedbacks?isPublic=true")?.data ?? [],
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
      api
        .fetchCached("/settings/contact_links")
        .catch(() => ({ data: { value: {} } })),
    ])
      .then(([fbRes, settingsRes]) => {
        if (ignore) return;
        setFeedbacks(fbRes?.data ?? []);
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

  // Danh sách các khóa học có xuất hiện trong feedback để hiện thanh lọc
  const courseFilters = useMemo(() => {
    const map = new Map();
    feedbacks.forEach((fb) => {
      const c = fb.campaignId;
      if (c?._id && c?.title) {
        if (!map.has(c._id)) {
          map.set(c._id, { _id: c._id, title: c.title, count: 0 });
        }
        map.get(c._id).count += 1;
      }
    });
    return Array.from(map.values());
  }, [feedbacks]);

  const activeCourseId = useMemo(() => {
    if (selectedCourseId === "ALL") return "ALL";
    return courseFilters.some((c) => c._id === selectedCourseId)
      ? selectedCourseId
      : "ALL";
  }, [selectedCourseId, courseFilters]);

  const visibleFeedbacks = useMemo(() => {
    if (activeCourseId === "ALL") return feedbacks;
    return feedbacks.filter((fb) => fb.campaignId?._id === activeCourseId);
  }, [feedbacks, activeCourseId]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: T.white,
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif',
      }}
    >
      <PublicNavHeader
        title="Feedback Học Viên"
        activeTab="feedback"
      />

      <div
        style={{
          maxWidth: 1240,
          margin: "0 auto",
          padding: isMobile ? "8px 14px 72px" : "10px 20px 80px",
        }}
      >
        {/* Dòng giới thiệu nhẹ nhàng */}
        <div
          style={{
            textAlign: "center",
            marginBottom: courseFilters.length > 0 ? (isMobile ? 16 : 22) : (isMobile ? 18 : 28),
          }}
        >
          <Text
            style={{
              color: T.gray3,
              fontSize: isMobile ? 13.5 : 15,
              fontWeight: 500,
            }}
          >
            Thành phẩm từ các học viên
          </Text>
        </div>

        {/* Bộ lọc theo khóa học (chỉ hiện nếu có feedback gắn khóa học) */}
        {!loading && courseFilters.length > 0 && (
          <div
            className="feedback-filter-bar"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: isMobile ? "flex-start" : "center",
              gap: 8,
              overflowX: "auto",
              paddingBottom: 6,
              marginBottom: isMobile ? 16 : 26,
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedCourseId("ALL")}
              className={`feedback-course-pill ${activeCourseId === "ALL" ? "active" : ""}`}
              style={{
                flexShrink: 0,
                border:
                  activeCourseId === "ALL"
                    ? "1px solid #B86B7B"
                    : "1px solid #E5E5EA",
                background: activeCourseId === "ALL" ? "#FDF2F5" : T.white,
                color: activeCourseId === "ALL" ? "#A85D6E" : "#52525B",
                borderRadius: 999,
                padding: isMobile ? "6px 14px" : "7px 16px",
                fontSize: isMobile ? 12.5 : 13,
                fontWeight: activeCourseId === "ALL" ? 600 : 500,
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.22s ease",
              }}
            >
              Tất cả ({feedbacks.length})
            </button>

            {courseFilters.map((course) => {
              const isActive = activeCourseId === course._id;
              return (
                <button
                  key={course._id}
                  type="button"
                  onClick={() => setSelectedCourseId(course._id)}
                  className={`feedback-course-pill ${isActive ? "active" : ""}`}
                  style={{
                    flexShrink: 0,
                    border: isActive
                      ? "1px solid #B86B7B"
                      : "1px solid #E5E5EA",
                    background: isActive ? "#FDF2F5" : T.white,
                    color: isActive ? "#A85D6E" : "#52525B",
                    borderRadius: 999,
                    padding: isMobile ? "6px 14px" : "7px 16px",
                    fontSize: isMobile ? 12.5 : 13,
                    fontWeight: isActive ? 600 : 500,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    transition: "all 0.22s ease",
                  }}
                >
                  {course.title} ({course.count})
                </button>
              );
            })}
          </div>
        )}

        {/* Nội dung thư viện ảnh Feedback (Masonry giữ nguyên tỉ lệ ảnh gốc) */}
        {loading ? (
          <Flex justify="center" style={{ padding: "84px 0" }}>
            <Spin size="large" />
          </Flex>
        ) : visibleFeedbacks.length === 0 ? (
          <div style={{ textAlign: "center", padding: "76px 16px" }}>
            <div style={{ fontSize: 38, marginBottom: 12 }}>✨</div>
            <Text style={{ color: T.gray3, fontSize: 15 }}>
              Hiện chưa có ảnh feedback nào được chia sẻ.
            </Text>
          </div>
        ) : (
          <div key={activeCourseId} className="schedule-view-enter">
            <Image.PreviewGroup>
              <div className="feedback-masonry-grid">
                {visibleFeedbacks.map((fb) => {
                  const hasMeta = Boolean(
                    fb.studentName?.trim() ||
                    fb.caption?.trim() ||
                    fb.campaignId?.title,
                  );

                  return (
                    <div
                      key={fb._id}
                      className="feedback-gallery-card"
                      style={{
                        borderRadius: isMobile ? 14 : 16,
                        background: T.white,
                        border: "1px solid #EFEFF4",
                        overflow: "hidden",
                        boxShadow: "0 2px 12px rgba(0, 0, 0, 0.03)",
                      }}
                    >
                      <div style={{ width: "100%", background: "#F8F8FA" }}>
                        <Image
                          src={fb.imageUrl}
                          alt={fb.studentName || fb.caption || "Feedback học viên Emisa"}
                          width="100%"
                          style={{
                            width: "100%",
                            height: "auto",
                            display: "block",
                          }}
                          preview={{ mask: null }}
                        />
                      </div>

                      {hasMeta && (
                        <div
                          style={{
                            padding: isMobile ? "10px 11px 12px" : "12px 14px 14px",
                          }}
                        >
                          {fb.campaignId?.title && (
                            <div
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                color: "#A85D6E",
                                marginBottom:
                                  fb.studentName?.trim() || fb.caption?.trim()
                                    ? 4
                                    : 0,
                                lineHeight: 1.3,
                              }}
                            >
                              {fb.campaignId.title}
                            </div>
                          )}

                          {fb.studentName?.trim() && (
                            <div
                              style={{
                                fontSize: isMobile ? 13 : 13.5,
                                fontWeight: 700,
                                color: T.black,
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
                                color: "#6E6E73",
                                lineHeight: 1.5,
                                marginTop: fb.studentName?.trim() ? 4 : 0,
                              }}
                            >
                              {fb.caption}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Image.PreviewGroup>
          </div>
        )}
      </div>

      {/* Nút tròn nổi Thông tin liên hệ & Địa chỉ Studio */}
      <FloatingContactWidget contactLinks={contactLinks} />
    </div>
  );
}
