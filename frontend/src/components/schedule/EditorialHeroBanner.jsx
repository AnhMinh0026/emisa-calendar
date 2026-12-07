import { memo } from "react";
import { Input, Grid } from "antd";
import { ArrowRightOutlined, SearchOutlined } from "@ant-design/icons";
import heroModelImg from "../../assets/hero-model.png";

// Các hạt trang trí nổi động theo hướng chéo mũi tên đằng sau ảnh chủ thể (đơn sắc #111217)
const HERO_PARTICLES = [
  { id: "p1", cx: 74, cy: 205, r: 4.0, opacity: 0.72, duration: "4.4s", delay: "0s" },
  { id: "p2", cx: 122, cy: 140, r: 3.2, opacity: 0.62, duration: "5.1s", delay: "-1.2s" },
  { id: "p3", cx: 168, cy: 102, r: 4.5, opacity: 0.56, duration: "5.4s", delay: "-2.6s" },
  { id: "p4", cx: 342, cy: 108, r: 3.8, opacity: 0.78, duration: "4.6s", delay: "-0.6s" },
  { id: "p5", cx: 398, cy: 146, r: 5.0, opacity: 0.54, duration: "5.8s", delay: "-1.9s" },
  { id: "p6", cx: 458, cy: 112, r: 3.8, opacity: 0.82, duration: "4.8s", delay: "-3.1s" },
  { id: "p7", cx: 492, cy: 198, r: 3.5, opacity: 0.68, duration: "4.5s", delay: "-0.9s" },
  { id: "p8", cx: 454, cy: 318, r: 4.4, opacity: 0.62, duration: "5.5s", delay: "-2.8s" },
  { id: "p9", cx: 394, cy: 382, r: 3.4, opacity: 0.74, duration: "4.9s", delay: "-1.5s" },
  { id: "p10", cx: 88, cy: 342, r: 3.8, opacity: 0.66, duration: "5.2s", delay: "-3.4s" },
  { id: "p11", cx: 52, cy: 274, r: 3.2, opacity: 0.76, duration: "4.2s", delay: "-2.1s" },
  { id: "p12", cx: 478, cy: 392, r: 4.0, opacity: 0.55, duration: "5.9s", delay: "-0.4s" },
  { id: "p13", cx: 118, cy: 266, r: 2.8, opacity: 0.64, duration: "4.7s", delay: "-1.8s" },
  { id: "p14", cx: 416, cy: 242, r: 3.6, opacity: 0.72, duration: "4.3s", delay: "-2.5s" },
  { id: "p15", cx: 368, cy: 76, r: 3.0, opacity: 0.65, duration: "5.0s", delay: "-3.8s" },
  { id: "p16", cx: 64, cy: 408, r: 3.5, opacity: 0.58, duration: "5.6s", delay: "-1.1s" },
];

const HERO_SPARKLES = [
  { id: "s1", x: 356, y: 122, size: 14, delay: "0s", duration: "3.1s" },
  { id: "s2", x: 106, y: 158, size: 12, delay: "-1.1s", duration: "3.5s" },
  { id: "s3", x: 476, y: 264, size: 13, delay: "-2.0s", duration: "3.2s" },
  { id: "s4", x: 76, y: 318, size: 11, delay: "-0.6s", duration: "3.7s" },
  { id: "s5", x: 432, y: 96, size: 11, delay: "-1.7s", duration: "2.9s" },
];

/**
 * Hero Banner phong cách High-Fashion / Editorial Monochrome (#111217 & #DFE5EB):
 * - Cột trái (~55%): Eyebrow, H1 2 dòng ("Khóa Học" + khối đen "Makeup Cá Nhân"),
 *   tagline gạch chân mảnh, mô tả 3 dòng, nút CTA "Đăng Ký Ngay ->" & ô tìm kiếm.
 * - Cột phải (~45%): Ảnh chủ thể tách nền căn đáy, mũi tên hình học đen than + bóng xám bạc,
 *   lưới chấm halftone chuyển động sóng & các hạt nổi tinh tế đằng sau ảnh.
 */
const EditorialHeroBanner = memo(function EditorialHeroBanner({
  courseSearch,
  onSearchChange,
  onScrollToCourses,
}) {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;
  const isTablet = !screens.lg;

  return (
    <section
      className="user-editorial-hero"
      style={{
        marginTop: "calc(var(--user-nav-h, 74px) * -1)",
        paddingTop: isMobile ? 68 : isTablet ? 96 : 94,
      }}
    >
      {/* Họa tiết nền Editorial: đường cong vector xám bạc mảnh, lưới chấm góc trái & sao 4 cánh góc phải */}
      <svg
        className="user-editorial-hero-bg"
        viewBox="0 0 1440 680"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id="emisa-hero-dots-sm"
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="3" cy="3" r="2.2" fill="#111217" fillOpacity="0.62" />
          </pattern>
        </defs>

        {/* Các đường cong vector mảnh tinh tế màu xám bạc */}
        <path
          d="M -80 430 Q 130 580 390 610"
          fill="none"
          stroke="rgba(17, 18, 23, 0.2)"
          strokeWidth="1.25"
        />
        <path
          d="M 380 710 Q 370 595 425 510"
          fill="none"
          stroke="rgba(17, 18, 23, 0.16)"
          strokeWidth="1.15"
        />
        <circle
          cx="1245"
          cy="345"
          r="255"
          fill="none"
          stroke="rgba(17, 18, 23, 0.15)"
          strokeWidth="1.2"
        />
        <path
          d="M 1195 -40 Q 1235 160 1465 320"
          fill="none"
          stroke="rgba(17, 18, 23, 0.12)"
          strokeWidth="1.1"
        />
        <circle
          cx="1385"
          cy="610"
          r="98"
          fill="none"
          stroke="rgba(17, 18, 23, 0.22)"
          strokeWidth="1.15"
        />

        {/* Cụm lưới chấm tròn nhỏ ở góc dưới bên trái */}
        <rect
          x="58"
          y="588"
          width="84"
          height="42"
          fill="url(#emisa-hero-dots-sm)"
        />

        {/* Ngôi sao 4 cánh ánh vàng tinh tế ở góc dưới bên phải */}
        <path
          d="M 1384 580 Q 1384 606 1410 606 Q 1384 606 1384 632 Q 1384 606 1358 606 Q 1384 606 1384 580 Z"
          fill="#EAB308"
          fillOpacity="0.48"
        />
      </svg>

      {/* Bố cục 2 cột (Desktop 55% / 45%, Mobile xếp dọc gọn gàng) — đồng bộ padding 1240px với Header */}
      <div
        className="user-editorial-hero-inner"
        style={{
          paddingLeft: isMobile ? 16 : 24,
          paddingRight: isMobile ? 16 : 24,
        }}
      >
        {/* CỘT TRÁI: Nội dung Editorial + CTA + Tìm kiếm */}
        <div className="user-editorial-copy">
          <span className="user-editorial-eyebrow user-reveal user-reveal-delay-1">
            EMISA MAKEUP ACADEMY
          </span>

          <h1
            className="user-editorial-h1 user-reveal user-reveal-delay-2"
            style={{
              fontSize: isMobile
                ? "clamp(17px, 4.7vw, 22px)"
                : isTablet
                  ? "clamp(38px, 5.8vw, 52px)"
                  : "clamp(40px, 3.85vw, 56px)",
            }}
          >
            <span className="user-editorial-h1-line1">Khóa Học</span>
            <span className="user-editorial-h1-box">Makeup Cá Nhân</span>
          </h1>

          <div>
            <div
              className="user-editorial-tagline user-reveal user-reveal-delay-3"
              style={{
                fontSize: isMobile ? 11.5 : isTablet ? 19 : 21.5,
              }}
            >
              {isMobile ? (
                <span className="user-editorial-mobile-quote">
                  <span style={{ display: "block", whiteSpace: "nowrap" }}>
                    <span className="user-editorial-quote-mark">“</span>
                    Định Hình Phong Cách
                  </span>
                  <span style={{ display: "block", whiteSpace: "nowrap" }}>
                    Tự Tin Tỏa Sáng
                    <span className="user-editorial-quote-mark">”</span>
                  </span>
                </span>
              ) : (
                "Định Hình Phong Cách - Tự Tin Tỏa Sáng"
              )}
            </div>
          </div>

          <p
            className="user-editorial-desc user-reveal user-reveal-delay-3"
            style={{ fontSize: isMobile ? 13 : 15 }}
          >
            Mỗi hành trình làm đẹp là duy nhất. Hãy để Emisa đồng hành giúp bạn
            làm chủ kỹ thuật trang điểm từ cơ bản đến nâng cao.
          </p>

          {/* Cụm hành động CTA + Ô tìm kiếm khóa học (trên mobile chuyển thanh tìm kiếm xuống ngay trên danh sách khóa học) */}
          <div className="user-editorial-actions user-reveal user-reveal-delay-4">
            <button
              type="button"
              id="btn-hero-register-now"
              className="user-editorial-cta"
              onClick={onScrollToCourses}
            >
              <span>Đăng Ký Ngay</span>
              <span className="user-editorial-cta-arrow" aria-hidden="true">
                <ArrowRightOutlined style={{ fontSize: 13 }} />
              </span>
            </button>

            <div className="user-hero-search-wrap">
              <Input
                id="input-search-home-course"
                allowClear
                value={courseSearch}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Tìm kiếm tên khóa học"
                prefix={
                  <SearchOutlined
                    style={{
                      color: "rgba(17, 18, 23, 0.58)",
                      fontSize: 14.5,
                      marginRight: 6,
                    }}
                  />
                }
                className="user-hero-search"
              />
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: Mũi tên hình học + Lưới chấm động & hạt nổi + Ảnh chủ thể căn đáy */}
        <div className="user-editorial-visual">
          <svg
            className="user-editorial-arrow-backdrop"
            viewBox="0 0 540 520"
            preserveAspectRatio="xMidYMax meet"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id="emisa-model-dots"
                width="13"
                height="13"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="3" cy="3" r="1.9" fill="#111217" fillOpacity="0.26" />
              </pattern>
              <pattern
                id="emisa-model-dots-hi"
                width="13"
                height="13"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="3" cy="3" r="2.75" fill="#111217" fillOpacity="0.88" />
              </pattern>
              <radialGradient id="emisa-dots-fade" cx="50%" cy="54%" r="50%">
                <stop offset="35%" stopColor="white" stopOpacity="1" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <mask id="emisa-dots-mask">
                <rect width="540" height="520" fill="url(#emisa-dots-fade)" />
              </mask>

              {/* Dải sóng ánh sáng chéo quét qua lưới chấm (dùng animateTransform chuẩn SVG để mượt trên mọi trình duyệt) */}
              <linearGradient
                id="emisa-dots-wave-grad"
                x1="0%"
                y1="100%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="black" stopOpacity="0" />
                <stop offset="36%" stopColor="black" stopOpacity="0" />
                <stop offset="50%" stopColor="white" stopOpacity="1" />
                <stop offset="64%" stopColor="black" stopOpacity="0" />
                <stop offset="100%" stopColor="black" stopOpacity="0" />
              </linearGradient>
              <mask id="emisa-dots-wave-mask">
                <rect
                  x="-260"
                  y="-260"
                  width="1060"
                  height="1040"
                  fill="url(#emisa-dots-wave-grad)"
                >
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    from="-280 280"
                    to="280 -280"
                    dur="3.6s"
                    repeatCount="indefinite"
                  />
                </rect>
              </mask>

              {/* ClipPath & dải ánh sáng xám băng lướt dọc theo mũi tên đen */}
              <clipPath id="emisa-arrow-clip">
                <polygon points="132,525 224,525 478,266 510,298 525,180 408,200 440,232" />
              </clipPath>
              <linearGradient
                id="emisa-arrow-sheen-grad"
                x1="0%"
                y1="100%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#DFE5EB" stopOpacity="0" />
                <stop offset="42%" stopColor="#DFE5EB" stopOpacity="0" />
                <stop offset="50%" stopColor="#DFE5EB" stopOpacity="0.28" />
                <stop offset="58%" stopColor="#DFE5EB" stopOpacity="0" />
                <stop offset="100%" stopColor="#DFE5EB" stopOpacity="0" />
              </linearGradient>
              {/* Gradient ánh vàng kim tạo điểm nhấn tinh tế cho các tia sáng 4 cánh */}
              <linearGradient
                id="emisa-sparkle-gold"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="52%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#CA8A04" />
              </linearGradient>
            </defs>

            {/* Lớp 1: Cụm lưới chấm halftone trôi nhịp nhẹ phía sau chủ thể */}
            <g className="user-editorial-dots-drift" mask="url(#emisa-dots-mask)">
              <rect
                x="25"
                y="95"
                width="470"
                height="395"
                fill="url(#emisa-model-dots)"
              />
              {/* Lớp chấm nhấn đậm gợn sóng chéo theo trục mũi tên */}
              <rect
                x="25"
                y="95"
                width="470"
                height="395"
                fill="url(#emisa-model-dots-hi)"
                mask="url(#emisa-dots-wave-mask)"
              />
            </g>

            {/* Lớp 2: Các hạt tròn nhỏ lơ lửng chậm rãi theo đường chéo */}
            <g>
              {HERO_PARTICLES.map((p) => (
                <circle
                  key={p.id}
                  cx={p.cx}
                  cy={p.cy}
                  r={p.r}
                  fill="#111217"
                  fillOpacity={p.opacity}
                  className="user-editorial-particle"
                  style={{
                    animationDuration: p.duration,
                    animationDelay: p.delay,
                  }}
                />
              ))}
            </g>

            {/* Lớp 3: Các tia sáng 4 cánh ánh vàng lấp lánh tạo điểm nhấn quanh hậu cảnh */}
            <g>
              {HERO_SPARKLES.map((s) => (
                <path
                  key={s.id}
                  d={`M ${s.x} ${s.y - s.size} Q ${s.x} ${s.y} ${s.x + s.size} ${s.y} Q ${s.x} ${s.y} ${s.x} ${s.y + s.size} Q ${s.x} ${s.y} ${s.x - s.size} ${s.y} Q ${s.x} ${s.y} ${s.x} ${s.y - s.size} Z`}
                  fill="url(#emisa-sparkle-gold)"
                  className="user-editorial-sparkle"
                  style={{
                    transformOrigin: `${s.x}px ${s.y}px`,
                    animationDuration: s.duration,
                    animationDelay: s.delay,
                  }}
                />
              ))}
            </g>

            {/* Lớp bóng đổ xám bạc phía sau mũi tên hình học (thở nhẹ tạo chiều sâu) */}
            <g className="user-editorial-arrow-shadow" opacity="0.22">
              <polygon
                points="28,525 104,525 426,216 460,248 479,132 360,154 394,186"
                fill="#111217"
              />
            </g>

            {/* Mũi tên hình học lớn màu #111217 hướng chéo lên góc trên-phải + vệt sáng lướt tinh tế */}
            <g className="user-editorial-arrow-main">
              <polygon
                points="132,525 224,525 478,266 510,298 525,180 408,200 440,232"
                fill="#111217"
              />
              <rect
                x="0"
                y="0"
                width="540"
                height="540"
                fill="url(#emisa-arrow-sheen-grad)"
                clipPath="url(#emisa-arrow-clip)"
              >
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  from="-360 360"
                  to="360 -360"
                  dur="4.4s"
                  repeatCount="indefinite"
                />
              </rect>
            </g>
          </svg>

          {/* Ảnh chủ thể tách nền căn sát mép đáy */}
          <img
            src={heroModelImg}
            alt="EMISA Makeup Academy"
            className="user-editorial-model user-reveal user-reveal-delay-2"
          />
        </div>
      </div>
    </section>
  );
});

export default EditorialHeroBanner;
