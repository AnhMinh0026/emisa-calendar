import { memo } from "react";

/**
 * Nền trang trí Editorial tối giản cho các trang phụ (Feedback, Chính sách):
 * Đường cong vector xám bạc mảnh, cụm lưới chấm nhỏ và ngôi sao 4 cánh đồng bộ 100% Hero trang chủ.
 */
const EditorialSubpageBg = memo(function EditorialSubpageBg() {
  return (
    <svg
      className="user-editorial-hero-bg"
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="emisa-sub-dots"
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="3" cy="3" r="1.9" fill="#111217" fillOpacity="0.45" />
        </pattern>
      </defs>

      <path
        d="M -60 220 Q 170 330 420 350"
        fill="none"
        stroke="rgba(17, 18, 23, 0.14)"
        strokeWidth="1.2"
      />
      <circle
        cx="1310"
        cy="120"
        r="210"
        fill="none"
        stroke="rgba(17, 18, 23, 0.12)"
        strokeWidth="1.15"
      />
      <rect x="52" y="268" width="84" height="42" fill="url(#emisa-sub-dots)" />
      <path
        d="M 1368 258 Q 1368 280 1390 280 Q 1368 280 1368 302 Q 1368 280 1346 280 Q 1368 280 1368 258 Z"
        fill="rgba(17, 18, 23, 0.14)"
      />
    </svg>
  );
});

export default EditorialSubpageBg;
