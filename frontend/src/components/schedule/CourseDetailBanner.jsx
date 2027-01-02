import { memo } from "react";
import { Grid } from "antd";
import { ArrowLeftOutlined, FireFilled } from "@ant-design/icons";
import { fmtMoney } from "../../utils/formatters";

/**
 * Banner tràn toàn chiều ngang (Full-bleed) cho trang xem lịch chi tiết khóa học:
 * - Lấy chính ảnh thumbnail khóa học làm nền mờ nghệ thuật (backdrop blur + burgundy scrim)
 * - Đáy banner hòa tan mượt vào nền đỏ đô #59070D của trang
 * - Hiển thị nút Quay lại, nhãn thương hiệu, tên khóa học nổi bật và thông số tóm tắt trên nền mờ
 */
const CourseDetailBanner = memo(function CourseDetailBanner({
  campaign,
  onBackToCourses,
  eyebrowText = "LỊCH KHAI GIẢNG • EMISA",
  backLabel = "Quay lại",
  showMetaPills = true,
}) {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  if (!campaign) return null;

  const hasThumbnail = Boolean(campaign.thumbnailUrl?.trim());
  const metaPills = [
    campaign.price != null ? `Học phí: ${fmtMoney(campaign.price)}` : null,
    campaign.totalSessions != null
      ? `Thời lượng: ${campaign.totalSessions} buổi`
      : null,
    campaign.classSize?.trim() ? `Quy mô: ${campaign.classSize.trim()}` : null,
  ].filter(Boolean);

  return (
    <section
      className="user-course-banner"
      style={{
        marginTop: "calc(var(--user-nav-h, 74px) * -1)",
        paddingTop: isMobile ? 80 : 98,
        paddingBottom: isMobile ? 34 : 46,
      }}
    >
      {/* Lớp ảnh nền mờ tràn hết chiều ngang */}
      {hasThumbnail ? (
        <div className="user-course-banner-bg" aria-hidden="true">
          <img
            src={campaign.thumbnailUrl}
            alt=""
            className="user-course-banner-bg-img"
          />
        </div>
      ) : (
        <div className="user-course-banner-bg-fallback" aria-hidden="true" />
      )}

      {/* Lớp phủ chuyển sắc đỏ đô làm dịu ảnh mờ & hòa mượt xuống nền trang */}
      <div className="user-course-banner-scrim" aria-hidden="true" />

      {/* Nội dung chữ nằm trên nền mờ */}
      <div
        className="user-course-banner-inner"
        style={{
          maxWidth: "var(--user-container, 1240px)",
          margin: "0 auto",
          padding: isMobile ? "0 16px" : "0 24px",
        }}
      >
        {/* Hàng trên: Nút Quay lại gọn gàng bên trái */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-start",
            marginBottom: isMobile ? 16 : 18,
          }}
        >
          <button
            type="button"
            id="btn-back-to-courses"
            onClick={onBackToCourses}
            className="user-back-btn"
          >
            <ArrowLeftOutlined
              className="user-back-btn-icon"
              style={{ fontSize: 12, transition: "transform 0.24s ease" }}
            />
            <span>{backLabel}</span>
          </button>
        </div>

        {/* Khối tiêu đề chính căn giữa trên nền mờ */}
        <div style={{ textAlign: "center", maxWidth: 860, margin: "0 auto" }}>
          <div
            className="user-reveal user-reveal-delay-1"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              marginBottom: isMobile ? 8 : 10,
            }}
          >
            {campaign.isHot && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "3px 8px",
                  borderRadius: 6,
                  background: "#FFFFFF",
                  color: "#111217",
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                }}
              >
                <FireFilled style={{ fontSize: 10 }} />
                HOT
              </span>
            )}
            <span
              style={{
                fontFamily: "var(--font-body)",
                fontSize: isMobile ? 11 : 12,
                fontWeight: 600,
                letterSpacing: "0.24em",
                textTransform: "uppercase",
                color: "rgba(223, 229, 235, 0.8)",
              }}
            >
              {eyebrowText}
            </span>
          </div>

          <h1
            className="user-course-banner-title user-reveal user-reveal-delay-2"
            style={{
              fontSize: isMobile
                ? "clamp(28px, 8.2vw, 40px)"
                : "clamp(38px, 4.6vw, 56px)",
            }}
          >
            {campaign.title}
          </h1>

          {/* Mô tả ngắn (tối đa 2 dòng cho gọn gàng) */}
          {campaign.description?.trim() && (
            <p
              className="user-reveal user-reveal-delay-3"
              style={{
                maxWidth: 660,
                margin: isMobile ? "10px auto 0" : "12px auto 0",
                fontSize: isMobile ? 13 : 14.5,
                lineHeight: 1.58,
                color: "rgba(223, 229, 235, 0.86)",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {campaign.description}
            </p>
          )}

          {/* Thông số tóm tắt dạng kính mờ thanh lịch */}
          {showMetaPills && metaPills.length > 0 && (
            <div
              className="user-reveal user-reveal-delay-4"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: isMobile ? 8 : 10,
                marginTop: isMobile ? 16 : 20,
              }}
            >
              {metaPills.map((label) => (
                <span key={label} className="user-course-banner-pill">
                  {label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
});

export default CourseDetailBanner;
