import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Typography, Flex, Spin, Grid, ConfigProvider } from "antd";
import {
  FilePdfOutlined,
  DownloadOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
  ArrowLeftOutlined,
  ExportOutlined,
} from "@ant-design/icons";
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import api from "../services/api";
import PublicNavHeader from "../components/schedule/PublicNavHeader";
import LiquidSilkHeroBg from "../components/schedule/LiquidSilkHeroBg";
import KineticMarquee from "../components/schedule/KineticMarquee";
import FloatingContactWidget from "../components/schedule/FloatingContactWidget";
import UserFooter from "../components/schedule/UserFooter";
import "../styles/userTheme.css";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const { Text } = Typography;

// Fallback file tĩnh nếu Admin chưa tải file PDF lên trong mục Cài đặt
const FALLBACK_POLICY_PDF_URL = "/chinh-sach.pdf";
const POLICY_SETTING_URL = "/settings/policy_pdf";

const API_BASE_URL = (
  api.defaults.baseURL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const USER_ANTD_THEME = {
  token: {
    colorPrimary: "#59070D",
    colorTextBase: "#59070D",
    colorBgContainer: "#FFFFFF",
    borderRadius: 12,
    fontFamily:
      '"Be Vietnam Pro", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  },
};

const isIOSDevice = () => {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
};

const hasPdfSignature = (bytes) => {
  const scanLimit = Math.min(bytes.length - 5, 1024);
  for (let i = 0; i <= scanLimit; i++) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d // -
    ) {
      return true;
    }
  }
  return false;
};

/**
 * Đảm bảo PDF.js worker hoạt động ổn định trên iOS Safari / WebView
 * (nạp trực tiếp module worker vào globalThis.pdfjsWorker để tránh lỗi Module Worker trên WebKit).
 */
const ensurePdfWorkerReady = async () => {
  if (!isIOSDevice() || globalThis.pdfjsWorker?.WorkerMessageHandler) {
    return;
  }
  const workerModule = await import(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs"
  );
  if (workerModule?.WorkerMessageHandler) {
    globalThis.pdfjsWorker = workerModule;
  }
};

/**
 * Render từng trang PDF ra Canvas sắc nét (HiDPI / Retina) để người dùng
 * lướt đọc mượt mà trên cả Desktop lẫn iOS Safari / Android Chrome.
 */
const PdfPageCanvas = memo(function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  targetWidth,
  zoom,
}) {
  const canvasRef = useRef(null);
  const [rendering, setRendering] = useState(true);
  const [aspectRatio, setAspectRatio] = useState(1.414);

  useEffect(() => {
    if (!pdfDoc || !targetWidth || !canvasRef.current) return undefined;

    let cancelled = false;
    let renderTask = null;
    const canvasEl = canvasRef.current;

    const renderPage = async () => {
      setRendering(true);
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        setAspectRatio(baseViewport.height / baseViewport.width);

        const cssWidth = Math.max(240, targetWidth * zoom);
        const cssScale = cssWidth / baseViewport.width;
        // Giới hạn DPR trên iOS để không vượt trần bộ nhớ Canvas của WebKit
        const maxDpr = isIOSDevice() ? 1.75 : 2.25;
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

        const viewport = page.getViewport({ scale: cssScale * dpr });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(cssWidth)}px`;
        canvas.style.height = `${Math.floor(cssWidth * (baseViewport.height / baseViewport.width))}px`;

        renderTask = page.render({
          canvasContext: context,
          viewport,
          background: "#FFFFFF",
        });

        await renderTask.promise;
        if (!cancelled) {
          setRendering(false);
        }
      } catch (err) {
        if (err?.name !== "RenderingCancelledException" && !cancelled) {
          console.error(`[PDF] Lỗi render trang ${pageNumber}:`, err);
          setRendering(false);
        }
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // Bỏ qua lỗi hủy task cũ
        }
      }
      // Giải phóng bộ nhớ GPU Canvas trên iOS Safari khi unmount
      if (canvasEl) {
        canvasEl.width = 0;
        canvasEl.height = 0;
      }
    };
  }, [pdfDoc, pageNumber, targetWidth, zoom]);

  const minHeight = Math.round(
    Math.max(240, targetWidth * zoom) * aspectRatio,
  );

  return (
    <div className="user-pdf-sheet" style={{ minHeight: rendering ? minHeight : undefined }}>
      {rendering && (
        <div className="user-pdf-sheet-loading">
          <Spin size="default" />
        </div>
      )}

      <canvas ref={canvasRef} className="user-pdf-canvas" />
    </div>
  );
});

export default function CustomerPolicyPage() {
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  const [contactLinks, setContactLinks] = useState(
    () => api.getCached("/settings/contact_links")?.data?.value ?? null,
  );
  const [policyMeta, setPolicyMeta] = useState(
    () => api.getCached(POLICY_SETTING_URL)?.data?.value ?? null,
  );
  const [metaResolved, setMetaResolved] = useState(
    () => api.getCached(POLICY_SETTING_URL) !== null,
  );
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [pdfLoading, setPdfLoading] = useState(true);
  const [pdfError, setPdfError] = useState(null);
  const [pdfErrorDetail, setPdfErrorDetail] = useState("");
  const [zoom, setZoom] = useState(1);

  const stageRef = useRef(null);
  const [stageWidth, setStageWidth] = useState(820);

  // Tải thông tin liên hệ và metadata file PDF Chính sách từ backend
  useEffect(() => {
    let ignore = false;
    Promise.all([
      api
        .fetchCached("/settings/contact_links")
        .catch(() => ({ data: { value: {} } })),
      api
        .fetchCached(POLICY_SETTING_URL)
        .catch(() => ({ data: { value: null } })),
    ]).then(([contactRes, policyRes]) => {
      if (ignore) return;
      setContactLinks(contactRes?.data?.value ?? {});
      setPolicyMeta(policyRes?.data?.value ?? null);
      setMetaResolved(true);
    });
    return () => {
      ignore = true;
    };
  }, []);

  const hasRemotePdf = Boolean(policyMeta?.pdfUrl);
  const versionParam = encodeURIComponent(policyMeta?.updatedAt || "1");
  const activePdfUrl = hasRemotePdf
    ? `${API_BASE_URL}/settings/policy-pdf/file?v=${versionParam}`
    : FALLBACK_POLICY_PDF_URL;
  const activeDownloadUrl = hasRemotePdf
    ? `${API_BASE_URL}/settings/policy-pdf/file?download=1&v=${versionParam}`
    : FALLBACK_POLICY_PDF_URL;
  const displayFileName =
    policyMeta?.fileName || "Chinh-sach-EMISA-Makeup-Academy.pdf";

  // Đo bề rộng khung đọc PDF để căn chuẩn trên cả Desktop & Mobile
  useEffect(() => {
    const updateWidth = () => {
      const el = stageRef.current;
      if (el) {
        const w = el.clientWidth;
        if (w > 0) {
          setStageWidth(Math.min(w, 860));
          return;
        }
      }
      setStageWidth(Math.min(window.innerWidth - (window.innerWidth < 576 ? 28 : 48), 860));
    };

    updateWidth();
    window.addEventListener("resize", updateWidth);

    let observer;
    if (typeof ResizeObserver !== "undefined" && stageRef.current) {
      observer = new ResizeObserver(updateWidth);
      observer.observe(stageRef.current);
    }

    return () => {
      window.removeEventListener("resize", updateWidth);
      if (observer) observer.disconnect();
    };
  }, []);

  // Tải tài liệu PDF bằng fetch -> ArrayBuffer rồi truyền vào PDF.js Legacy
  // (tránh triệt để lỗi Range Request / CORS / ES2026 trên iOS Safari & WebView)
  useEffect(() => {
    if (!metaResolved) return undefined;

    let cancelled = false;
    let loadingTask = null;
    const abortController = new AbortController();

    const loadPdf = async () => {
      setPdfLoading(true);
      setPdfError(null);
      setPdfErrorDetail("");
      try {
        await ensurePdfWorkerReady();

        const response = await fetch(activePdfUrl, {
          signal: abortController.signal,
          credentials: "omit",
        });

        const contentType = response.headers.get("content-type") || "";
        if (!response.ok || contentType.includes("text/html")) {
          throw new Error(
            response.ok ? "MISSING_PDF" : `HTTP_${response.status}`,
          );
        }

        const arrayBuffer = await response.arrayBuffer();
        if (cancelled) return;

        const pdfBytes = new Uint8Array(arrayBuffer);
        if (!hasPdfSignature(pdfBytes)) {
          throw new Error("MISSING_PDF");
        }

        const openDocument = (bytes) =>
          getDocument({
            data: bytes,
            disableRange: true,
            disableStream: true,
            isEvalSupported: false,
            isOffscreenCanvasSupported: false,
            isImageDecoderSupported: false,
            useWasm: false,
            useWorkerFetch: false,
            cMapPacked: true,
          });

        try {
          loadingTask = openDocument(pdfBytes.slice());
          const doc = await loadingTask.promise;
          if (cancelled) {
            if (loadingTask && !loadingTask.destroyed) {
              Promise.resolve(loadingTask.destroy()).catch(() => {});
            }
            return;
          }
          setPdfDoc(doc);
          setNumPages(doc.numPages);
        } catch (firstErr) {
          // Fallback tự động: nếu Web Worker bị chặn, nạp worker ngay trên luồng chính rồi thử lại
          if (cancelled || globalThis.pdfjsWorker?.WorkerMessageHandler) {
            throw firstErr;
          }
          const workerModule = await import(
            "pdfjs-dist/legacy/build/pdf.worker.min.mjs"
          );
          if (workerModule?.WorkerMessageHandler) {
            globalThis.pdfjsWorker = workerModule;
          }
          loadingTask = openDocument(pdfBytes.slice());
          const doc = await loadingTask.promise;
          if (cancelled) {
            if (loadingTask && !loadingTask.destroyed) {
              Promise.resolve(loadingTask.destroy()).catch(() => {});
            }
            return;
          }
          setPdfDoc(doc);
          setNumPages(doc.numPages);
        }
      } catch (err) {
        if (err?.name === "AbortError" || cancelled) return;
        console.error("[PolicyPDF] Không thể tải PDF:", err);
        setPdfDoc(null);
        setNumPages(0);
        setPdfError(
          err?.message === "MISSING_PDF"
            ? "Chính sách học viên đang được EMISA cập nhật. Vui lòng quay lại sau."
            : "Không thể tải tài liệu chính sách. Vui lòng thử tải lại trang hoặc mở file trực tiếp.",
        );
        if (err?.message && err.message !== "MISSING_PDF") {
          setPdfErrorDetail(String(err.message).slice(0, 140));
        }
      } finally {
        if (!cancelled) {
          setPdfLoading(false);
        }
      }
    };

    loadPdf();

    return () => {
      cancelled = true;
      abortController.abort();
      // pdfjs-dist: chỉ gọi destroy() trên loadingTask (PDFDocumentProxy không có .destroy())
      if (loadingTask && !loadingTask.destroyed) {
        try {
          Promise.resolve(loadingTask.destroy()).catch(() => {});
        } catch {
          // Bỏ qua lỗi dọn dẹp khi rời trang
        }
      }
    };
  }, [metaResolved, activePdfUrl]);

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))));
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoom(1);
  }, []);

  const pageNumbers = Array.from({ length: numPages }, (_, idx) => idx + 1);

  return (
    <ConfigProvider theme={USER_ANTD_THEME}>
      <div className="user-theme">
        <PublicNavHeader activeTab="policy" />

        {/* Matching Duotone Luxury Hero + 3D Liquid Silk Ribbon */}
        <section
          className="user-hero"
          style={{
            marginTop: isMobile ? -58 : -66,
            paddingTop: isMobile ? 96 : 114,
            paddingBottom: isMobile ? 44 : 60,
            paddingLeft: isMobile ? 18 : 24,
            paddingRight: isMobile ? 18 : 24,
            minHeight: isMobile ? 250 : 320,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <LiquidSilkHeroBg />

          <div className="user-hero-content">
            <span className="user-hero-eyebrow user-reveal user-reveal-delay-1">
              EMISA MAKEUP ACADEMY
            </span>

            <h1
              className="user-hero-title user-reveal user-reveal-delay-2"
              style={{
                fontSize: isMobile
                  ? "clamp(40px, 11.5vw, 54px)"
                  : "clamp(54px, 6.2vw, 82px)",
              }}
            >
              CHÍNH SÁCH
            </h1>

            <p
              className="user-hero-subtitle user-reveal user-reveal-delay-3"
              style={{
                fontSize: isMobile ? 13.5 : 15.5,
                marginTop: isMobile ? 18 : 22,
                marginBottom: 0,
              }}
            >
              Vui lòng lướt đọc kỹ quy định đăng ký & quyền lợi học viên trước khi chọn lớp
            </p>
          </div>
        </section>

        {/* Full-Width Kinetic Marquee */}
        <KineticMarquee />

        {/* Khu vực trình đọc PDF đặt chính giữa trang */}
        <main
          style={{
            position: "relative",
            zIndex: 3,
            maxWidth: 960,
            margin: "0 auto",
            padding: isMobile ? "24px 14px 42px" : "40px 24px 56px",
            minHeight: "52vh",
          }}
        >
          {/* Thanh công cụ gọn nhẹ dạng Apple Glass phía trên tài liệu */}
          <div className="user-pdf-toolbar user-reveal">
            <div className="user-pdf-toolbar-info">
              <span className="user-pdf-toolbar-icon" aria-hidden="true">
                <FilePdfOutlined />
              </span>
              <div>
                <div className="user-pdf-toolbar-title">
                  Chính sách học viên EMISA
                </div>
                <div className="user-pdf-toolbar-sub">
                  {pdfLoading
                    ? "Đang tải tài liệu..."
                    : numPages > 0
                      ? `${numPages} trang · Lướt xuống để đọc toàn bộ`
                      : "Tài liệu PDF chính thức"}
                </div>
              </div>
            </div>

            <div className="user-pdf-toolbar-controls">
              {numPages > 0 && (
                <div className="user-pdf-zoom-group" aria-label="Thu phóng tài liệu">
                  <button
                    type="button"
                    className="user-pdf-tool-btn"
                    onClick={handleZoomOut}
                    disabled={zoom <= 0.75}
                    aria-label="Thu nhỏ"
                    title="Thu nhỏ"
                  >
                    <ZoomOutOutlined />
                  </button>
                  <button
                    type="button"
                    className="user-pdf-zoom-readout"
                    onClick={handleZoomReset}
                    title="Đặt lại 100%"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    className="user-pdf-tool-btn"
                    onClick={handleZoomIn}
                    disabled={zoom >= 1.5}
                    aria-label="Phóng to"
                    title="Phóng to"
                  >
                    <ZoomInOutlined />
                  </button>
                </div>
              )}

              <a
                href={activePdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="user-pdf-tool-btn"
                title="Mở PDF trong tab mới"
                aria-label="Mở PDF trong tab mới"
              >
                <ExportOutlined />
              </a>

              <a
                href={activeDownloadUrl}
                download={displayFileName}
                className="user-pdf-download-btn"
              >
                <DownloadOutlined />
                <span>{isMobile ? "Tải" : "Tải PDF"}</span>
              </a>
            </div>
          </div>

          {/* Khung hiển thị các trang PDF xếp dọc ở chính giữa */}
          <div ref={stageRef} className="user-pdf-stage">
            {pdfLoading ? (
              <div className="user-pdf-state-card">
                <Flex vertical align="center" gap={14}>
                  <Spin size="large" />
                  <Text style={{ color: "var(--cream-soft)", fontSize: 14 }}>
                    Đang chuẩn bị tài liệu chính sách...
                  </Text>
                </Flex>
              </div>
            ) : pdfError ? (
              <div className="user-pdf-state-card">
                <div className="user-pdf-state-icon">
                  <FilePdfOutlined />
                </div>
                <div
                  style={{
                    color: "var(--cream-main)",
                    fontSize: 16,
                    fontWeight: 700,
                    marginBottom: 8,
                  }}
                >
                  Chưa thể hiển thị bản xem trước PDF
                </div>
                <Text
                  style={{
                    color: "var(--cream-soft)",
                    fontSize: 13.5,
                    display: "block",
                    maxWidth: 460,
                    margin: "0 auto 14px",
                    lineHeight: 1.6,
                  }}
                >
                  {pdfError}
                </Text>
                {pdfErrorDetail && (
                  <Text
                    style={{
                      color: "rgba(255, 255, 255, 0.45)",
                      fontSize: 11.5,
                      display: "block",
                      marginBottom: 16,
                      fontFamily: "monospace",
                    }}
                  >
                    Chi tiết: {pdfErrorDetail}
                  </Text>
                )}
                <a
                  href={activePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="user-pdf-download-btn"
                  style={{ display: "inline-flex" }}
                >
                  <ExportOutlined />
                  <span>Mở file PDF trực tiếp</span>
                </a>
              </div>
            ) : (
              <div
                className={`user-pdf-pages-scroll ${zoom > 1 ? "is-zoomed" : ""}`}
              >
                <div className="user-pdf-pages-stack">
                  {pageNumbers.map((pageNumber) => (
                    <PdfPageCanvas
                      key={pageNumber}
                      pdfDoc={pdfDoc}
                      pageNumber={pageNumber}
                      targetWidth={stageWidth}
                      zoom={zoom}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Nút điều hướng quay lại Lịch học sau khi đã đọc xong */}
          <div style={{ textAlign: "center", marginTop: isMobile ? 28 : 36 }}>
            <button
              type="button"
              className="user-policy-back-btn"
              onClick={() => {
                try {
                  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                } catch {
                  window.scrollTo(0, 0);
                }
                navigate("/");
              }}
            >
              <span className="user-policy-back-arrow" aria-hidden="true">
                <ArrowLeftOutlined style={{ fontSize: 13.5 }} />
              </span>
              <span>Đã đọc xong · Quay lại xem lịch khai giảng</span>
            </button>
          </div>
        </main>

        <UserFooter contactLinks={contactLinks} />

        <FloatingContactWidget contactLinks={contactLinks} />
      </div>
    </ConfigProvider>
  );
}
