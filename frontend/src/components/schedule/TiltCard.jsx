import { memo, useCallback, useEffect, useRef } from "react";

/**
 * 3D Perspective Tilt Card with Silky Delta-Time Exponential Smoothing
 * - Measures pointer coordinates against the static outer wrapper (prevents rect-jitter feedback)
 * - Smoothly interpolates rotateX, rotateY, vertical lift, and glare opacity/position together
 *   so hover entry, movement, and exit have zero abrupt snap on any display refresh rate.
 */
const TiltCard = memo(function TiltCard({
  children,
  maxTilt = 4.2,
  maxLift = 6,
  className = "",
  style,
}) {
  const wrapperRef = useRef(null);
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const stateRef = useRef({
    rx: 0,
    ry: 0,
    lift: 0,
    tx: 0,
    ty: 0,
    tLift: 0,
    gx: 50,
    gy: 50,
    tgx: 50,
    tgy: 50,
    gOpacity: 0,
    tgOpacity: 0,
    active: false,
    lastTime: 0,
    rafId: 0,
  });

  const canHover = useCallback(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }, []);

  const stepAnimation = useCallback((now) => {
    const s = stateRef.current;
    const card = cardRef.current;
    const glare = glareRef.current;
    if (!card) {
      s.rafId = 0;
      return;
    }

    // Clamp dt so tab switches never cause jumps
    const dt = s.lastTime ? Math.min(0.05, (now - s.lastTime) / 1000) : 1 / 60;
    s.lastTime = now;

    // Frame-rate independent smooth exponential damping
    const speed = s.active ? 9.5 : 7.5;
    const alpha = 1 - Math.exp(-speed * dt);
    const glareAlpha = 1 - Math.exp(-11 * dt);

    s.rx += (s.tx - s.rx) * alpha;
    s.ry += (s.ty - s.ry) * alpha;
    s.lift += (s.tLift - s.lift) * alpha;
    s.gx += (s.tgx - s.gx) * glareAlpha;
    s.gy += (s.tgy - s.gy) * glareAlpha;
    s.gOpacity += (s.tgOpacity - s.gOpacity) * alpha;

    card.style.transform = `translate3d(0, ${s.lift.toFixed(2)}px, 0) rotateX(${s.rx.toFixed(3)}deg) rotateY(${s.ry.toFixed(3)}deg)`;

    if (glare) {
      glare.style.background = `radial-gradient(circle 300px at ${s.gx.toFixed(1)}% ${s.gy.toFixed(1)}%, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.12) 45%, rgba(255, 255, 255, 0) 75%)`;
      glare.style.opacity = s.gOpacity.toFixed(3);
    }

    const settled =
      !s.active &&
      Math.abs(s.rx) < 0.02 &&
      Math.abs(s.ry) < 0.02 &&
      Math.abs(s.lift) < 0.04 &&
      s.gOpacity < 0.005;

    if (settled) {
      s.rx = 0;
      s.ry = 0;
      s.lift = 0;
      s.gOpacity = 0;
      s.lastTime = 0;
      card.style.transform = "translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg)";
      if (glare) glare.style.opacity = "0";
      s.rafId = 0;
    } else {
      s.rafId = requestAnimationFrame(stepAnimation);
    }
  }, []);

  const ensureLoop = useCallback(() => {
    if (!stateRef.current.rafId) {
      stateRef.current.lastTime = 0;
      stateRef.current.rafId = requestAnimationFrame(stepAnimation);
    }
  }, [stepAnimation]);

  const handlePointerEnter = useCallback(
    (e) => {
      if (!canHover() || !wrapperRef.current) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));

      const s = stateRef.current;
      // Start glare right where the pointer entered so it fades in smoothly without sweeping from center
      if (!s.active && s.gOpacity < 0.05) {
        s.gx = px * 100;
        s.gy = py * 100;
      }
      s.active = true;
      s.tx = (0.5 - py) * (maxTilt * 2);
      s.ty = (px - 0.5) * (maxTilt * 2);
      s.tLift = -maxLift;
      s.tgx = px * 100;
      s.tgy = py * 100;
      s.tgOpacity = 1;
      ensureLoop();
    },
    [canHover, ensureLoop, maxLift, maxTilt],
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!canHover() || !wrapperRef.current) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));

      const s = stateRef.current;
      s.active = true;
      s.tx = (0.5 - py) * (maxTilt * 2);
      s.ty = (px - 0.5) * (maxTilt * 2);
      s.tLift = -maxLift;
      s.tgx = px * 100;
      s.tgy = py * 100;
      s.tgOpacity = 1;
      ensureLoop();
    },
    [canHover, ensureLoop, maxLift, maxTilt],
  );

  const handlePointerLeave = useCallback(() => {
    const s = stateRef.current;
    s.active = false;
    s.tx = 0;
    s.ty = 0;
    s.tLift = 0;
    s.tgOpacity = 0;
    ensureLoop();
  }, [ensureLoop]);

  useEffect(() => {
    const state = stateRef.current;
    return () => {
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
      }
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className={`user-tilt-wrapper ${className}`}
      style={style}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={cardRef} className="user-tilt-card">
        {children}
        <div ref={glareRef} className="user-tilt-glare" aria-hidden="true" />
      </div>
    </div>
  );
});

export default TiltCard;
