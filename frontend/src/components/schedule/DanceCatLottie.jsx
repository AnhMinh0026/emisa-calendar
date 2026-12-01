import { memo, useEffect, useRef } from "react";
import lottie from "lottie-web/build/player/lottie_light";

let catAnimationPromise = null;

function loadCatAnimationData() {
  if (!catAnimationPromise) {
    catAnimationPromise = fetch("/Dance%20cat.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load Dance cat.json");
        return res.json();
      })
      .catch((err) => {
        catAnimationPromise = null;
        throw err;
      });
  }
  return catAnimationPromise;
}

function cloneAnimationData(data) {
  if (typeof structuredClone === "function") {
    return structuredClone(data);
  }
  return JSON.parse(JSON.stringify(data));
}

/**
 * Hiển thị hiệu ứng Lottie con mèo nhảy (public/Dance cat.json)
 * Dùng chung 1 lần tải JSON cho tất cả các nút Xem lịch trên trang
 */
const DanceCatLottie = memo(function DanceCatLottie({ size = 28 }) {
  const containerRef = useRef(null);

  useEffect(() => {
    let active = true;
    let animationInstance = null;

    loadCatAnimationData()
      .then((data) => {
        if (!active || !containerRef.current) return;
        animationInstance = lottie.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop: true,
          autoplay: true,
          animationData: cloneAnimationData(data),
          rendererSettings: {
            preserveAspectRatio: "xMidYMid meet",
          },
        });
      })
      .catch(() => {
        // Bỏ qua im lặng nếu không tải được file JSON
      });

    return () => {
      active = false;
      if (animationInstance) {
        animationInstance.destroy();
      }
    };
  }, []);

  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        pointerEvents: "none",
        overflow: "visible",
      }}
    >
      <span
        ref={containerRef}
        style={{
          width: size,
          height: size,
          display: "block",
          transform: "scale(1.22)",
          transformOrigin: "center",
        }}
      />
    </span>
  );
});

export default DanceCatLottie;
