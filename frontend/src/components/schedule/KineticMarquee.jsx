import { memo } from "react";

const DEFAULT_MARQUEE_SEGMENTS = [
  "EMISA MAKEUP ACADEMY",
  "BASIC NHÓM",
  "BASIC 1:1",
  "ADVANCED 1:1",
  "ĐĂNG KÝ NGAY",
];

/**
 * Full-width Kinetic Infinite Marquee (Obsidian Charcoal #111217 bar, Ice Grey #DFE5EB bold uppercase text)
 * Pauses smoothly on hover.
 */
const KineticMarquee = memo(function KineticMarquee({
  segments = DEFAULT_MARQUEE_SEGMENTS,
  ariaLabel = "EMISA Makeup Academy highlights",
}) {
  // Repeat segments enough times per half-track so wide 4K displays remain seamlessly filled
  const halfTrackItems = [...segments, ...segments, ...segments];

  return (
    <section
      className="user-marquee"
      aria-label={ariaLabel}
    >
      <div className="user-marquee-track">
        {[0, 1].map((copyIdx) => (
          <div
            key={copyIdx}
            className="user-marquee-group"
            aria-hidden={copyIdx === 1}
          >
            {halfTrackItems.map((label, idx) => (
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
