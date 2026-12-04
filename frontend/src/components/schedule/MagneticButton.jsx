import { memo, useCallback, useEffect, useRef } from "react";

/**
 * Magnetic Hover Button — pulls subtly toward the pointer on hover and springs back smoothly.
 */
const MagneticButton = memo(function MagneticButton({
  children,
  strength = 0.28,
  maxOffset = 8,
  className = "",
  style,
  type = "button",
  onClick,
  ...rest
}) {
  const btnRef = useRef(null);
  const posRef = useRef({ x: 0, y: 0, tx: 0, ty: 0, rafId: 0 });

  const canHover = useCallback(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }, []);

  const tick = useCallback(() => {
    const p = posRef.current;
    const el = btnRef.current;
    if (!el) {
      p.rafId = 0;
      return;
    }

    p.x += (p.tx - p.x) * 0.2;
    p.y += (p.ty - p.y) * 0.2;

    el.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0)`;

    if (
      Math.abs(p.tx - p.x) < 0.05 &&
      Math.abs(p.ty - p.y) < 0.05 &&
      p.tx === 0 &&
      p.ty === 0
    ) {
      el.style.transform = "translate3d(0, 0, 0)";
      p.rafId = 0;
    } else {
      p.rafId = requestAnimationFrame(tick);
    }
  }, []);

  const handlePointerMove = useCallback(
    (e) => {
      if (!canHover() || !btnRef.current) return;
      const rect = btnRef.current.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      posRef.current.tx = Math.max(-maxOffset, Math.min(maxOffset, dx));
      posRef.current.ty = Math.max(-maxOffset, Math.min(maxOffset, dy));
      if (!posRef.current.rafId) {
        posRef.current.rafId = requestAnimationFrame(tick);
      }
    },
    [canHover, maxOffset, strength, tick],
  );

  const handlePointerLeave = useCallback(() => {
    posRef.current.tx = 0;
    posRef.current.ty = 0;
    if (!posRef.current.rafId) {
      posRef.current.rafId = requestAnimationFrame(tick);
    }
  }, [tick]);

  useEffect(() => {
    const pos = posRef.current;
    return () => {
      if (pos.rafId) {
        cancelAnimationFrame(pos.rafId);
      }
    };
  }, []);

  return (
    <button
      ref={btnRef}
      type={type}
      className={className}
      style={style}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      {...rest}
    >
      {children}
    </button>
  );
});

export default MagneticButton;
