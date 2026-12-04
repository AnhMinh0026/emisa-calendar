import { memo, useEffect, useRef, useState } from "react";

const VERT_SHADER = `
  precision highp float;
  attribute vec2 aGrid; // x: u [0..1], y: v [-1..1]

  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uHalfW;
  uniform vec3 uP0;
  uniform vec3 uP1;
  uniform vec3 uP2;
  uniform vec3 uP3;
  uniform float uWidth;
  uniform float uTwist;
  uniform float uPhase;
  uniform float uSpeed;
  uniform float uFoldAmp;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec2 vClipPos;

  vec3 scalePoint(vec3 p) {
    return vec3(p.x * uHalfW, p.y, p.z);
  }

  vec3 evalBezier(float t) {
    float it = 1.0 - t;
    return it*it*it*scalePoint(uP0)
         + 3.0*it*it*t*scalePoint(uP1)
         + 3.0*it*t*t*scalePoint(uP2)
         + t*t*t*scalePoint(uP3);
  }

  vec3 evalBezierDeriv(float t) {
    float it = 1.0 - t;
    vec3 p0 = scalePoint(uP0);
    vec3 p1 = scalePoint(uP1);
    vec3 p2 = scalePoint(uP2);
    vec3 p3 = scalePoint(uP3);
    return 3.0*it*it*(p1 - p0)
         + 6.0*it*t*(p2 - p1)
         + 3.0*t*t*(p3 - p2);
  }

  vec3 surfacePoint(float u, float v) {
    float t = uTime * uSpeed + uPhase;

    // Spine curve with slow liquid drift
    vec3 spine = evalBezier(u);
    spine.y += sin(u * 4.0 - t * 0.9) * 0.055 + cos(u * 2.3 + t * 0.55) * 0.03;
    spine.z += cos(u * 3.4 - t * 0.75) * 0.075;

    vec3 tang = normalize(evalBezierDeriv(u) + vec3(0.0001, 0.0, 0.0));
    vec3 refUp = vec3(0.0, 0.0, 1.0);
    vec3 side = normalize(cross(tang, refUp));
    vec3 up = normalize(cross(side, tang));

    // Graceful 3D satin twist along ribbon length
    float angle = u * uTwist + sin(u * 2.9 - t * 0.68) * 0.34;
    float ca = cos(angle);
    float sa = sin(angle);
    vec3 rSide = side * ca + up * sa;
    vec3 rUp = -side * sa + up * ca;

    // Keep ends lush off-screen while tapering gently only at the far inner tail
    float widthWave = 0.78 + 0.34 * sin(u * 3.14159);
    float widthNow = uWidth * widthWave;

    // Multi-harmonic undulating silk pleats
    float fold1 = sin(v * 3.5 + u * 6.2 - t * 1.08) * uFoldAmp;
    float fold2 = cos(v * 7.0 - u * 4.0 + t * 0.82) * (uFoldAmp * 0.36);
    float curveArch = (1.0 - v * v) * 0.06;

    return spine + rSide * (v * widthNow) + rUp * (fold1 + fold2 + curveArch);
  }

  void main() {
    float u = aGrid.x;
    float v = aGrid.y;
    float epsU = 0.004;
    float epsV = 0.015;

    vec3 p = surfacePoint(u, v);
    vec3 pu = surfacePoint(min(1.0, u + epsU), v) - p;
    vec3 pv = surfacePoint(u, min(1.0, v + epsV)) - p;
    vec3 n = normalize(cross(pu, pv));

    // Smooth 3D tilt & parallax driven by mouse cursor
    float rotY = uMouse.x * 0.08;
    float rotX = -uMouse.y * 0.08;
    float cy = cos(rotY), sy = sin(rotY);
    float cx = cos(rotX), sx = sin(rotX);

    vec3 pr = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
    pr = vec3(pr.x, pr.y * cx - pr.z * sx, pr.y * sx + pr.z * cx);

    vec3 nr = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy);
    nr = vec3(nr.x, nr.y * cx - nr.z * sx, nr.y * sx + nr.z * cx);

    // Subtle horizontal & vertical parallax drift
    pr.x += uMouse.x * 0.055 * uHalfW * (0.7 + pr.z * 0.35);
    pr.y += uMouse.y * 0.045 * (0.7 + pr.z * 0.35);

    vNormal = normalize(nr);
    vWorldPos = pr;
    vUv = vec2(u, v);

    // Full-bleed perspective projection mapped directly across [-1, 1] viewport edges
    float persp = 2.6 / (2.6 - pr.z * 0.42);
    vec2 clipXY = vec2((pr.x / uHalfW) * persp, pr.y * persp);
    vClipPos = clipXY;

    gl_Position = vec4(clipXY, -pr.z * 0.22, 1.0);
  }
`;

const FRAG_SHADER = `
  precision highp float;

  uniform float uCreamMix; // 0.0 = burgundy silk, 1.0 = cream silk strand
  uniform float uOpacity;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec2 vClipPos;

  void main() {
    // STRICT DUOTONE PALETTE ONLY (#360307, #59070D, #750B14, #FFFFFF)
    vec3 RED_DARK = vec3(0.212, 0.012, 0.027);
    vec3 RED_MAIN = vec3(0.349, 0.027, 0.051);
    vec3 RED_GLOW = vec3(0.459, 0.043, 0.078);
    vec3 CREAM    = vec3(1.000, 1.000, 1.000);

    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;

    vec3 V = normalize(vec3(0.0, 0.0, 2.8) - vWorldPos);
    vec3 L1 = normalize(vec3(-0.55, 0.78, 0.85));
    vec3 L2 = normalize(vec3(0.72, -0.45, 0.65));

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);

    // Anisotropic-like satin specular highlights
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float specBroad = pow(max(dot(N, H1), 0.0), 10.0);
    float specSharp = pow(max(dot(N, H1), 0.0), 40.0);
    float specRim   = pow(max(dot(N, H2), 0.0), 18.0);

    // Fresnel silk edge sheen
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);

    // Delicate fine satin thread micro-lines along length
    float thread = 0.5 + 0.5 * sin(vUv.y * 46.0 + sin(vUv.x * 11.0) * 1.4);
    float sheenMask = 0.86 + 0.14 * thread;

    // Burgundy silk material (deep crimson troughs -> luminous cream specular ridges)
    vec3 burgundyCol = mix(RED_DARK, RED_MAIN, smoothstep(0.05, 0.65, diff1 * 0.85 + diff2 * 0.35));
    burgundyCol = mix(burgundyCol, RED_GLOW, smoothstep(0.25, 0.95, diff1 * 0.7 + specBroad * 0.75) * sheenMask);
    float creamHighlight = clamp(specSharp * 0.74 + fresnel * 0.44 + specRim * 0.22, 0.0, 1.0);
    burgundyCol = mix(burgundyCol, CREAM, creamHighlight * 0.68);

    // Luminous cream satin ribbon (warm cream body with subtle burgundy bounce shadow)
    vec3 creamShadow = mix(RED_MAIN, CREAM, 0.44);
    vec3 creamCol = mix(creamShadow, CREAM, smoothstep(0.04, 0.78, diff1 * 0.75 + diff2 * 0.4 + fresnel * 0.35));
    creamCol = mix(creamCol, CREAM, clamp(specBroad * 0.65 + specSharp * 0.9, 0.0, 1.0));

    vec3 color = mix(burgundyCol, creamCol, uCreamMix);

    // Soft silk edge feathering
    float edgeAlpha = smoothstep(1.0, 0.80, abs(vUv.y));
    float endAlpha = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.95, vUv.x);

    // Keep the center text area (EMISA MAKEUP ACADEMY / LỊCH HỌC / subtitle / search)
    // clean and uncluttered so typography stays razor sharp & effortless to read
    vec2 centerDelta = vec2(vClipPos.x / 0.33, (vClipPos.y - 0.04) / 0.76);
    float centerClear = smoothstep(0.58, 1.22, length(centerDelta));

    float alpha = edgeAlpha * endAlpha * uOpacity * centerClear;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

// 4 full-bleed 3D silk ribbons sweeping from far-left & far-right screen edges
// while keeping the central Hero typography zone wide open and crisp.
// X values are normalized to [-1..1] screen width (scaled by uHalfW in shader).
const RIBBONS = [
  // Left primary lush wine-red satin ribbon (sweeps from top-left edge down & across left wing)
  {
    p0: [-1.18, 0.74, -0.05],
    p1: [-0.82, -0.82, 0.28],
    p2: [-0.50, 0.14, 0.08],
    p3: [-0.24, -1.28, -0.22],
    width: 0.40,
    twist: 2.15,
    phase: 0.0,
    speed: 0.4,
    foldAmp: 0.082,
    creamMix: 0.0,
    opacity: 0.96,
  },
  // Left luminous cream silk accent ribbon intertwined along the left burgundy fold
  {
    p0: [-1.16, 0.20, 0.14],
    p1: [-0.86, -0.84, 0.38],
    p2: [-0.52, -0.02, 0.20],
    p3: [-0.28, -1.22, -0.08],
    width: 0.125,
    twist: 2.85,
    phase: 1.4,
    speed: 0.46,
    foldAmp: 0.05,
    creamMix: 0.92,
    opacity: 0.90,
  },
  // Right primary lush wine-red satin ribbon (rises from bottom-right wing & sweeps off far-right edge)
  {
    p0: [0.28, -1.28, -0.20],
    p1: [0.56, -0.44, 0.26],
    p2: [0.80, 0.44, 0.14],
    p3: [1.20, 0.56, -0.08],
    width: 0.42,
    twist: -2.25,
    phase: 2.6,
    speed: 0.38,
    foldAmp: 0.085,
    creamMix: 0.0,
    opacity: 0.96,
  },
  // Right luminous cream satin ribbon hugging the upper curve out to top-right edge
  {
    p0: [0.34, -1.20, -0.04],
    p1: [0.62, -0.28, 0.34],
    p2: [0.84, 0.58, 0.26],
    p3: [1.18, 0.86, 0.08],
    width: 0.13,
    twist: -2.95,
    phase: 4.1,
    speed: 0.44,
    foldAmp: 0.05,
    creamMix: 0.94,
    opacity: 0.90,
  },
];

function createRibbonMesh(segsU = 140, segsV = 24) {
  const vertices = [];
  const indices = [];

  for (let i = 0; i <= segsU; i++) {
    const u = i / segsU;
    for (let j = 0; j <= segsV; j++) {
      const v = (j / segsV) * 2 - 1;
      vertices.push(u, v);
    }
  }

  const rowStride = segsV + 1;
  for (let i = 0; i < segsU; i++) {
    for (let j = 0; j < segsV; j++) {
      const a = i * rowStride + j;
      const b = (i + 1) * rowStride + j;
      const c = (i + 1) * rowStride + (j + 1);
      const d = i * rowStride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  return {
    vertices: new Float32Array(vertices),
    indices: new Uint16Array(indices),
  };
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * 3D Liquid Silk Ribbon Background for the User Hero Section
 * - Full-bleed edge-to-edge WebGL 3D satin ribbons (#4E050A / #790B13 / #99121C / #FFFFFF)
 * - Frames left & right wings while keeping the central Hero typography clear & legible
 * - Smooth organic wave motion + mouse parallax 3D tilt + SVG fallback
 */
const LiquidSilkHeroBg = memo(function LiquidSilkHeroBg() {
  const canvasRef = useRef(null);
  const [fallbackSvg, setFallbackSvg] = useState(false);
  const svgWrapRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      premultipliedAlpha: false,
    });

    if (!gl) {
      setFallbackSvg(true);
      return undefined;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SHADER);
    if (!vs || !fs) {
      setFallbackSvg(true);
      return undefined;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFallbackSvg(true);
      return undefined;
    }

    gl.useProgram(program);

    const mesh = createRibbonMesh(140, 24);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    const aGridLoc = gl.getAttribLocation(program, "aGrid");
    gl.enableVertexAttribArray(aGridLoc);
    gl.vertexAttribPointer(aGridLoc, 2, gl.FLOAT, false, 0, 0);

    const loc = {
      uTime: gl.getUniformLocation(program, "uTime"),
      uMouse: gl.getUniformLocation(program, "uMouse"),
      uHalfW: gl.getUniformLocation(program, "uHalfW"),
      uP0: gl.getUniformLocation(program, "uP0"),
      uP1: gl.getUniformLocation(program, "uP1"),
      uP2: gl.getUniformLocation(program, "uP2"),
      uP3: gl.getUniformLocation(program, "uP3"),
      uWidth: gl.getUniformLocation(program, "uWidth"),
      uTwist: gl.getUniformLocation(program, "uTwist"),
      uPhase: gl.getUniformLocation(program, "uPhase"),
      uSpeed: gl.getUniformLocation(program, "uSpeed"),
      uFoldAmp: gl.getUniformLocation(program, "uFoldAmp"),
      uCreamMix: gl.getUniformLocation(program, "uCreamMix"),
      uOpacity: gl.getUniformLocation(program, "uOpacity"),
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0, 0, 0, 0);

    const mouseTarget = { x: 0, y: 0 };
    const mouseCurrent = { x: 0, y: 0 };
    let width = 1;
    let height = 1;

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width * dpr));
      height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    };

    const handlePointerMove = (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      mouseTarget.x = Math.max(-1, Math.min(1, nx));
      mouseTarget.y = Math.max(-1, Math.min(1, ny));
    };

    const handlePointerLeave = () => {
      mouseTarget.x = 0;
      mouseTarget.y = 0;
    };

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now) => {
      const elapsed = prefersReducedMotion ? 1.2 : (now - startTime) * 0.001;

      mouseCurrent.x += (mouseTarget.x - mouseCurrent.x) * 0.06;
      mouseCurrent.y += (mouseTarget.y - mouseCurrent.y) * 0.06;

      const aspect = width / Math.max(1, height);
      // Isotropic world half-width so ribbons span edge-to-edge on every screen aspect ratio
      const halfW = Math.max(1.0, Math.min(2.6, aspect * 0.56));

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);

      gl.uniform1f(loc.uTime, elapsed);
      gl.uniform2f(loc.uMouse, mouseCurrent.x, mouseCurrent.y);
      gl.uniform1f(loc.uHalfW, halfW);

      for (let i = 0; i < RIBBONS.length; i++) {
        const r = RIBBONS[i];
        gl.uniform3fv(loc.uP0, r.p0);
        gl.uniform3fv(loc.uP1, r.p1);
        gl.uniform3fv(loc.uP2, r.p2);
        gl.uniform3fv(loc.uP3, r.p3);
        gl.uniform1f(loc.uWidth, r.width);
        gl.uniform1f(loc.uTwist, r.twist);
        gl.uniform1f(loc.uPhase, r.phase);
        gl.uniform1f(loc.uSpeed, r.speed);
        gl.uniform1f(loc.uFoldAmp, r.foldAmp);
        gl.uniform1f(loc.uCreamMix, r.creamMix);
        gl.uniform1f(loc.uOpacity, r.opacity);
        gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  // Mouse parallax for fallback SVG if WebGL is unavailable
  useEffect(() => {
    if (!fallbackSvg) return undefined;
    const handleMove = (e) => {
      if (!svgWrapRef.current) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 18;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 12;
      svgWrapRef.current.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
    };
    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleMove);
  }, [fallbackSvg]);

  if (fallbackSvg) {
    return (
      <div
        ref={svgWrapRef}
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: "-24px",
          pointerEvents: "none",
          zIndex: 1,
          transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          style={{ width: "100%", height: "100%", display: "block" }}
        >
          <defs>
            <linearGradient id="emisaSilkRed" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#360307" />
              <stop offset="45%" stopColor="#750B14" />
              <stop offset="78%" stopColor="#59070D" />
              <stop offset="100%" stopColor="#360307" />
            </linearGradient>
            <linearGradient id="emisaSilkCream" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#750B14" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <path
            d="M-60,30 C90,260 190,450 360,290 C430,220 480,260 520,540 L420,540 C350,350 280,350 180,430 C60,520 -20,360 -90,150 Z"
            fill="url(#emisaSilkRed)"
            opacity="0.92"
          />
          <path
            d="M-40,130 C90,370 210,450 365,285 C425,225 465,280 500,530"
            fill="none"
            stroke="url(#emisaSilkCream)"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d="M930,540 C1020,330 1120,175 1290,145 C1380,130 1445,80 1510,18 L1530,175 C1400,220 1310,235 1190,335 C1100,415 1040,485 980,550 Z"
            fill="url(#emisaSilkRed)"
            opacity="0.92"
          />
          <path
            d="M965,530 C1070,320 1165,190 1320,130 C1405,100 1460,55 1515,12"
            fill="none"
            stroke="url(#emisaSilkCream)"
            strokeWidth="18"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        display: "block",
        pointerEvents: "none",
        zIndex: 1,
      }}
    />
  );
});

export default LiquidSilkHeroBg;
