import { memo, useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRightOutlined } from "@ant-design/icons";

export const POLICY_GUIDE_STORAGE_KEY = "emisa_policy_guide_snooze_until_v1";
const GUIDE_COOLDOWN_MS = 60 * 60 * 1000; // 1 giờ

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

const isGuideSnoozed = () => {
  try {
    const raw = localStorage.getItem(POLICY_GUIDE_STORAGE_KEY);
    if (!raw) return false;
    const expiresAt = Number(raw);
    return Number.isFinite(expiresAt) && Date.now() < expiresAt;
  } catch {
    return false;
  }
};

const snoozeGuide = () => {
  try {
    localStorage.setItem(
      POLICY_GUIDE_STORAGE_KEY,
      String(Date.now() + GUIDE_COOLDOWN_MS),
    );
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
};

/**
 * Spotlight Onboarding Guide chỉ dẫn mục "Chính sách" trên Header:
 * - Tự đo tọa độ thực của nút "Chính sách" qua getBoundingClientRect + ResizeObserver
 *   nên luôn khoanh tròn & trỏ mũi tên CHÍNH XÁC 100% trên mọi màn hình (Web & Mobile).
 * - Hiệu ứng vẽ vòng tròn + vẽ mũi tên cong mượt mà + thẻ kính mờ đồng bộ theme EMISA.
 * - Khi người dùng bấm xem/bỏ qua, tự động không hiển thị lại trong vòng 1 giờ (localStorage).
 */
const PolicyOnboardingGuide = memo(function PolicyOnboardingGuide({
  targetRef,
  activeTab,
  onOpenPolicy,
}) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [layout, setLayout] = useState(null);

  // Nếu người dùng đã vào thẳng trang Chính sách thì tạm ẩn chỉ dẫn trong 1 giờ
  useEffect(() => {
    if (activeTab === "policy") {
      snoozeGuide();
      setVisible(false);
    }
  }, [activeTab]);

  // Kích hoạt chỉ dẫn sau khi trang ổn định bố cục (~680ms) nếu đã hết thời gian ẩn 1 giờ
  useEffect(() => {
    if (activeTab === "policy") return undefined;
    if (isGuideSnoozed()) return undefined;

    const timer = window.setTimeout(() => {
      if (targetRef?.current) {
        setVisible(true);
      }
    }, 680);

    return () => window.clearTimeout(timer);
  }, [activeTab, targetRef]);

  const markSeen = useCallback(() => {
    snoozeGuide();
  }, []);

  const dismiss = useCallback(() => {
    if (closing) return;
    markSeen();
    setClosing(true);
    window.setTimeout(() => {
      setVisible(false);
      setClosing(false);
    }, 260);
  }, [closing, markSeen]);

  const handleGoToPolicy = useCallback(() => {
    markSeen();
    setVisible(false);
    setClosing(false);
    onOpenPolicy?.();
  }, [markSeen, onOpenPolicy]);

  // Tính toán tọa độ vòng khoanh tròn, mũi tên cong và thẻ callout theo viewport thực tế
  const computeLayout = useCallback(() => {
    const el = targetRef?.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Dùng clientWidth để khớp chính xác 100% với SVG fixed inset:0 (tránh lệch do thanh cuộn trên Web)
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = document.documentElement.clientHeight || window.innerHeight;
    const isMobile = vw < 576;
    const isTablet = vw >= 576 && vw < 768;

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // Đo khoảng trống thực tế tới cạnh phải màn hình và tới mục kế bên ("Feedback")
    // để vòng spotlight luôn căn giữa tuyệt đối chữ "Chính sách" và KHÔNG BAO GIỜ đè sang "Feedback"
    const prevRect = el.previousElementSibling?.getBoundingClientRect?.();
    const edgeMargin = isMobile ? 4 : 6;
    const desiredPadX = isMobile ? 8 : isTablet ? 10 : 14;
    const maxPadRight = Math.max(3, vw - edgeMargin - rect.right);
    const maxPadLeft = prevRect
      ? Math.max(3, rect.left - prevRect.right - 2)
      : maxPadRight;
    const safePadX = Math.max(3, Math.min(desiredPadX, maxPadLeft, maxPadRight));

    const ringW = rect.width + safePadX * 2;
    const ringH = isMobile ? 30 : isTablet ? 34 : 38;
    const ringLeft = clamp(centerX - ringW / 2, edgeMargin, vw - ringW - edgeMargin);
    const ringTop = clamp(centerY - ringH / 2, 4, vh - ringH - 4);
    const ringCx = ringLeft + ringW / 2;
    const ringCy = ringTop + ringH / 2;
    const ringBottom = ringTop + ringH;

    // Kích thước và vị trí thẻ Callout (căn giữa gọn trên Mobile, căn hài hòa dưới mục Chính sách trên Web)
    const cardW = isMobile ? Math.min(286, vw - 28) : 316;
    const arrowGap = isMobile ? 48 : 58;
    const cardTop = Math.min(ringBottom + arrowGap, vh - 190);
    const idealCardLeft = isMobile ? (vw - cardW) / 2 : ringCx - cardW * 0.72;
    const cardLeft = clamp(idealCardLeft, 14, vw - cardW - 14);

    // Mũi tên cong nối từ cạnh trên của thẻ Callout lên chính giữa đáy vòng khoanh tròn
    const startX = clamp(
      cardLeft + cardW * (isMobile ? 0.56 : 0.62),
      cardLeft + 44,
      cardLeft + cardW - 44,
    );
    const startY = cardTop - 4;
    const endX = clamp(ringCx, 16, vw - 16);
    const endY = ringBottom + 6;

    // Điểm điều khiển đường cong Bezier tạo độ uốn mềm mại và đầu mũi tên hướng thẳng vào tâm "Chính sách"
    const dy = Math.max(24, startY - endY);
    const dx = endX - startX;
    const cp1X = startX + dx * 0.08;
    const cp1Y = startY - dy * 0.58;
    const cp2X = endX - clamp(dx * 0.22, -18, 18);
    const cp2Y = endY + dy * 0.42;

    const arrowPath = `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${cp1X.toFixed(1)} ${cp1Y.toFixed(1)}, ${cp2X.toFixed(1)} ${cp2Y.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`;

    // Tính góc tiếp tuyến tại điểm cuối để đầu mũi tên luôn khớp hoàn hảo với đường cong
    const tangentX = endX - cp2X;
    const tangentY = endY - cp2Y;
    const angle = Math.atan2(tangentY, tangentX);
    const headLen = isMobile ? 9.5 : 11;
    const spread = 0.52;

    const leftWingX = endX - headLen * Math.cos(angle - spread);
    const leftWingY = endY - headLen * Math.sin(angle - spread);
    const rightWingX = endX - headLen * Math.cos(angle + spread);
    const rightWingY = endY - headLen * Math.sin(angle + spread);

    const arrowHeadPath = `M ${leftWingX.toFixed(1)} ${leftWingY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)} L ${rightWingX.toFixed(1)} ${rightWingY.toFixed(1)}`;

    setLayout({
      vw,
      vh,
      isMobile,
      ringLeft,
      ringTop,
      ringW,
      ringH,
      ringCx,
      ringCy,
      cardLeft,
      cardTop,
      cardW,
      arrowPath,
      arrowHeadPath,
    });
  }, [targetRef]);

  useLayoutEffect(() => {
    if (!visible) return undefined;
    computeLayout();

    const handleUpdate = () => computeLayout();
    window.addEventListener("resize", handleUpdate);
    window.addEventListener("scroll", handleUpdate, { passive: true });
    window.addEventListener("orientationchange", handleUpdate);

    let observer;
    if (typeof ResizeObserver !== "undefined" && targetRef?.current) {
      observer = new ResizeObserver(handleUpdate);
      observer.observe(targetRef.current);
      if (targetRef.current.parentElement) {
        observer.observe(targetRef.current.parentElement);
      }
      observer.observe(document.documentElement);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) computeLayout();
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("resize", handleUpdate);
      window.removeEventListener("scroll", handleUpdate);
      window.removeEventListener("orientationchange", handleUpdate);
      if (observer) observer.disconnect();
    };
  }, [visible, computeLayout, targetRef]);

  if (!visible || !layout || typeof document === "undefined") {
    return null;
  }

  const {
    vw,
    vh,
    isMobile,
    ringLeft,
    ringTop,
    ringW,
    ringH,
    ringCx,
    ringCy,
    cardLeft,
    cardTop,
    cardW,
    arrowPath,
    arrowHeadPath,
  } = layout;

  const maskId = "emisa-policy-spotlight-mask";

  return createPortal(
    <div
      className={`user-policy-guide-root ${closing ? "is-closing" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn xem chính sách khóa học"
    >
      {/* Lớp phủ mờ spotlight khoét lỗ đúng ngay mục "Chính sách" (không đóng khi bấm ra ngoài) */}
      <svg
        className="user-policy-guide-svg"
        width={vw}
        height={vh}
        viewBox={`0 0 ${vw} ${vh}`}
      >
        <defs>
          <mask id={maskId}>
            <rect width={vw} height={vh} fill="white" />
            <rect
              x={ringLeft}
              y={ringTop}
              width={ringW}
              height={ringH}
              rx={ringH / 2}
              ry={ringH / 2}
              fill="black"
            />
          </mask>

          <filter id="emisa-guide-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Nền tối dịu có khoét spotlight sáng tại nút Chính sách */}
        <rect
          width={vw}
          height={vh}
          fill="rgba(17, 18, 23, 0.52)"
          mask={`url(#${maskId})`}
          className="user-policy-guide-backdrop"
        />

        {/* Vòng hào quang thở nhẹ quanh nút Chính sách */}
        <rect
          x={ringLeft - 3}
          y={ringTop - 3}
          width={ringW + 6}
          height={ringH + 6}
          rx={(ringH + 6) / 2}
          ry={(ringH + 6) / 2}
          fill="none"
          stroke="rgba(223, 229, 235, 0.45)"
          strokeWidth="1.5"
          className="user-policy-guide-pulse-ring"
          style={{ transformOrigin: `${ringCx}px ${ringCy}px` }}
        />

        {/* Nét khoanh tròn tinh tế tự vẽ bao quanh mục "Chính sách" */}
        <rect
          x={ringLeft}
          y={ringTop}
          width={ringW}
          height={ringH}
          rx={ringH / 2}
          ry={ringH / 2}
          fill="none"
          stroke="#DFE5EB"
          strokeWidth="2.2"
          strokeLinecap="round"
          pathLength="100"
          filter="url(#emisa-guide-glow)"
          className="user-policy-guide-draw-circle"
        />

        {/* Mũi tên cong tự vẽ hướng từ thẻ chỉ dẫn tới vòng khoanh tròn */}
        <g className="user-policy-guide-arrow-group">
          <path
            d={arrowPath}
            fill="none"
            stroke="#DFE5EB"
            strokeWidth="2.2"
            strokeLinecap="round"
            pathLength="100"
            filter="url(#emisa-guide-glow)"
            className="user-policy-guide-draw-arrow"
          />
          <path
            d={arrowHeadPath}
            fill="none"
            stroke="#DFE5EB"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength="100"
            filter="url(#emisa-guide-glow)"
            className="user-policy-guide-draw-arrowhead"
          />
        </g>
      </svg>

      {/* Vùng click trong suốt nằm đè đúng nút "Chính sách" để bấm thẳng vào là mở trang */}
      <button
        type="button"
        onClick={handleGoToPolicy}
        aria-label="Mở trang Chính sách"
        className="user-policy-guide-hotspot"
        style={{
          left: ringLeft,
          top: ringTop,
          width: ringW,
          height: ringH,
          borderRadius: ringH / 2,
        }}
      />

      {/* Thẻ chỉ dẫn phong cách Apple Glass đồng bộ màu rượu vang EMISA */}
      <div
        className="user-policy-guide-card"
        style={{
          left: cardLeft,
          top: cardTop,
          width: cardW,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="user-policy-guide-eyebrow">
          <span className="user-policy-guide-eyebrow-dot" aria-hidden="true" />
          <span>LƯU Ý TRƯỚC KHI ĐĂNG KÝ</span>
        </div>

        <p className="user-policy-guide-title">
          Emisa mời bạn dành chút thời gian xem nhanh chính sách trước khi chọn lịch học nhé
        </p>

        <p className="user-policy-guide-desc">
          Bao gồm quy định giữ chỗ, đặt cọc, đổi lịch và quyền lợi tại lớp EMISA.
        </p>

        <div className="user-policy-guide-actions">
          <button
            type="button"
            className="user-policy-guide-btn-primary"
            onClick={handleGoToPolicy}
          >
            <span>Xem chính sách</span>
            <ArrowRightOutlined style={{ fontSize: isMobile ? 11.5 : 12 }} />
          </button>

          <button
            type="button"
            className="user-policy-guide-btn-ghost"
            onClick={dismiss}
          >
            Bỏ qua
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
});

export default PolicyOnboardingGuide;
