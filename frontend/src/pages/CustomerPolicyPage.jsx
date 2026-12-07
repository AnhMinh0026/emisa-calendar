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
import EditorialSubpageBg from "../components/schedule/EditorialSubpageBg";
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
    colorPrimary: "#111217",
    colorTextBase: "#111217",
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
        const pageRatio = baseViewport.height / baseViewport.width;
        setAspectRatio(pageRatio);

        const isIOS = isIOSDevice();
        const rawDpr = window.devicePixelRatio || 1;
        const displayWidth = Math.max(240, Math.round(targetWidth * zoom));
        const displayHeight = Math.round(displayWidth * pageRatio);

        // Đảm bảo độ nét chuẩn Retina 3x (iPhone 14 Pro) & AMOLED 1.5K/2K (OnePlus Ace 5):
        // Giữ tối thiểu native DPR và bề rộng render >= 1440px trên mobile (1600px trên PC)
        // để chữ nhỏ và thao tác phóng to vẫn sắc nét như trên máy tính.
        const minRenderWidth = displayWidth < 600 ? 1440 : 1600;
        const desiredScale = Math.min(
          Math.max(rawDpr, minRenderWidth / displayWidth),
          4,
        );

        // Giới hạn theo tổng số pixel thực tế của Canvas (thay vì bóp cứng DPR thấp)
        // để vừa siêu sắc nét vừa an toàn tuyệt đối với giới hạn GPU WebKit trên iOS.
        const totalPages = Math.max(1, pdfDoc.numPages || 1);
        const maxCanvasDim = 4096;
        const maxCanvasPixels = isIOS
          ? Math.max(3_200_000, Math.min(8_500_000, Math.floor(24_000_000 / totalPages)))
          : 12_000_000;
        const maxScaleByDim = Math.min(
          maxCanvasDim / displayWidth,
          maxCanvasDim / displayHeight,
        );
        const maxScaleByArea = Math.sqrt(
          maxCanvasPixels / (displayWidth * displayHeight),
        );
        const outputScale = Math.max(
          1,
          Math.min(desiredScale, maxScaleByDim, maxScaleByArea),
        );

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const context = canvas.getContext("2d", { alpha: false });
        if (!context) return;

        const renderWidth = Math.round(displayWidth * outputScale);
        const renderHeight = Math.round(displayHeight * outputScale);

        canvas.width = renderWidth;
        canvas.height = renderHeight;
        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayHeight}px`;

        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";

        const cssViewport = page.getViewport({
          scale: displayWidth / baseViewport.width,
        });
        const scaleX = renderWidth / cssViewport.width;
        const scaleY = renderHeight / cssViewport.height;
        const transform =
          scaleX !== 1 || scaleY !== 1 ? [scaleX, 0, 0, scaleY, 0, 0] : undefined;

        renderTask = page.render({
          canvasContext: context,
          viewport: cssViewport,
          transform,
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
          setStageWidth(Math.max(240, Math.min(w - 2, 860)));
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
              Promise.resolve(loadingTask.destroy()).catch(() => { });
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
              Promise.resolve(loadingTask.destroy()).catch(() => { });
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
          Promise.resolve(loadingTask.destroy()).catch(() => { });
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

  const handleBackToSchedule = useCallback(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, 0);
    }
    navigate("/");
  }, [navigate]);

  const pageNumbers = Array.from({ length: numPages }, (_, idx) => idx + 1);

  return (
    <ConfigProvider theme={USER_ANTD_THEME}>
      <div className="user-theme">
        <PublicNavHeader activeTab="policy" />

        {/* Matching Editorial Monochrome Subpage Hero */}
        <section
          className="user-subhero"
          style={{
            marginTop: "calc(var(--user-nav-h, 74px) * -1)",
            paddingTop: isMobile ? 100 : 122,
            paddingBottom: isMobile ? 44 : 60,
            paddingLeft: isMobile ? 18 : 24,
            paddingRight: isMobile ? 18 : 24,
            minHeight: isMobile ? 250 : 320,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderBottom: "1px solid rgba(17, 18, 23, 0.08)",
          }}
        >
          <EditorialSubpageBg />

          <div className="user-hero-content">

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

        {/* Thanh công cụ PDF dính toàn chiều ngang (Full-bleed sticky ngay dưới Navbar) */}
        <div className="user-pdf-sticky-bar">
          <div className="user-pdf-toolbar-inner">
            <div className="user-pdf-toolbar-left">
              <button
                type="button"
                id="btn-policy-top-back"
                className="user-pdf-inline-back-btn"
                onClick={handleBackToSchedule}
              >
                <ArrowLeftOutlined className="user-pdf-side-back-icon" />
                <span>Quay lại</span>
              </button>

              <span className="user-pdf-toolbar-divider" aria-hidden="true" />

              <div className="user-pdf-toolbar-info">
                <span className="user-pdf-toolbar-icon" aria-hidden="true">
                  <FilePdfOutlined />
                </span>
                <div style={{ minWidth: 0 }}>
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

              <div className="user-pdf-toolbar-actions">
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
                  <span>Tải PDF</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Khu vực trình đọc PDF đặt chính giữa trang */}
        <main
          style={{
            position: "relative",
            zIndex: 3,
            maxWidth: 908,
            margin: "0 auto",
            padding: isMobile ? "20px 14px 42px" : "28px 24px 56px",
            minHeight: "52vh",
          }}
        >

          {/* Khung hiển thị các trang PDF xếp dọc ở chính giữa */}
          <div ref={stageRef} className="user-pdf-stage">
            {pdfLoading ? (
              <div className="user-pdf-state-card">
                <Flex vertical align="center" gap={14}>
                  <Spin size="large" />
                  <Text style={{ color: "var(--ink-muted)", fontSize: 14 }}>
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
                    color: "var(--ink-main)",
                    fontSize: 16,
                    fontWeight: 700,
                    marginBottom: 8,
                  }}
                >
                  Chưa thể hiển thị bản xem trước PDF
                </div>
                <Text
                  style={{
                    color: "var(--ink-soft)",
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
                      color: "var(--ink-muted)",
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
              onClick={handleBackToSchedule}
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
