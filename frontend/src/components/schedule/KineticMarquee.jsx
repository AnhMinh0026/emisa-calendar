import { memo } from "react";

const MARQUEE_SEGMENTS = [
  "EMISA MAKEUP ACADEMY",
  "BASIC NHÓM",
  "BASIC 1:1",
  "ADVANCED 1:1",
  "ĐĂNG KÝ NGAY",
];

// Repeat segments enough times per half-track so wide 4K displays remain seamlessly filled
const HALF_TRACK_ITEMS = [
  ...MARQUEE_SEGMENTS,
  ...MARQUEE_SEGMENTS,
  ...MARQUEE_SEGMENTS,
];

/**
 * Full-width Kinetic Infinite Marquee (Warm Cream #FFF0DC bar, Wine Red #790B13 bold uppercase text)
 * Pauses smoothly on hover.
 */
const KineticMarquee = memo(function KineticMarquee() {
  return (
    <section
      className="user-marquee"
      aria-label="EMISA Makeup Academy highlights"
    >
      <div className="user-marquee-track">
        {[0, 1].map((copyIdx) => (
          <div
            key={copyIdx}
            className="user-marquee-group"
            aria-hidden={copyIdx === 1}
          >
            {HALF_TRACK_ITEMS.map((label, idx) => (
              <span key={`${copyIdx}-${idx}`} className="user-marquee-item">
                <span className="user-marquee-dot" aria-hidden="true" />
                <span>{label}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
});

export default KineticMarquee;
