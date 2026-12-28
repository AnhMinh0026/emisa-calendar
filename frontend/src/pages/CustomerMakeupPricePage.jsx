import { useEffect, useState, useMemo } from "react";
import { Typography, Flex, Spin, Grid, ConfigProvider } from "antd";
import { FacebookFilled, MessageOutlined, TagsOutlined } from "@ant-design/icons";
import api from "../services/api";
import PublicNavHeader from "../components/schedule/PublicNavHeader";
import EditorialSubpageBg from "../components/schedule/EditorialSubpageBg";
import KineticMarquee from "../components/schedule/KineticMarquee";
import FloatingContactWidget from "../components/schedule/FloatingContactWidget";
import UserFooter from "../components/schedule/UserFooter";
import {
  DEFAULT_MAKEUP_META,
  toRomanNumeral,
  formatMakeupPrice,
  splitDescriptionLines,
} from "../utils/makeupPricing";
import "../styles/userTheme.css";

const { Text } = Typography;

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

const MAKEUP_MARQUEE_SEGMENTS = [
  "EMISA MAKEUP STUDIO",
  "MAKEUP BASIC",
  "MAKEUP PREMIUM",
  "BRIDAL MAKEUP",
  "HAIRSTYLIST RIÊNG",
  "ĐẶT LỊCH NGAY",
];

export default function CustomerMakeupPricePage() {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  const [categories, setCategories] = useState(
    () => api.getCached("/makeup-services?isPublic=true")?.data?.categories ?? [],
  );
  const [meta, setMeta] = useState(() => {
    const cached = api.getCached("/settings/makeup_pricing_meta")?.data?.value;
    return {
      subtitle: cached?.subtitle ?? DEFAULT_MAKEUP_META.subtitle,
      footerNote: cached?.footerNote ?? DEFAULT_MAKEUP_META.footerNote,
    };
  });
  const [contactLinks, setContactLinks] = useState(
    () => api.getCached("/settings/contact_links")?.data?.value ?? null,
  );
  const [loading, setLoading] = useState(
    () => !api.getCached("/makeup-services?isPublic=true"),
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState("ALL");

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.fetchCached("/makeup-services?isPublic=true"),
      api
        .fetchCached("/settings/makeup_pricing_meta")
        .catch(() => ({ data: { value: null } })),
      api
        .fetchCached("/settings/contact_links")
        .catch(() => ({ data: { value: {} } })),
    ])
      .then(([pricingRes, metaRes, settingsRes]) => {
        if (ignore) return;
        setCategories(pricingRes?.data?.categories ?? []);
        const val = metaRes?.data?.value;
        if (val) {
          setMeta({
            subtitle:
              val.subtitle !== undefined
                ? val.subtitle
                : DEFAULT_MAKEUP_META.subtitle,
            footerNote:
              val.footerNote !== undefined
                ? val.footerNote
                : DEFAULT_MAKEUP_META.footerNote,
          });
        }
        setContactLinks(settingsRes?.data?.value ?? {});
      })
      .catch(() => {
        // Giữ nguyên dữ liệu hiện có nếu mạng chập chờn
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Gắn sẵn số La Mã (I, II, III...) theo đúng thứ tự tổng thể để khi lọc 1 mục vẫn giữ đúng số mục
  const indexedCategories = useMemo(
    () =>
      categories.map((cat, idx) => ({
        ...cat,
        roman: toRomanNumeral(idx + 1),
      })),
    [categories],
  );

  const activeCategoryId = useMemo(() => {
    if (selectedCategoryId === "ALL") return "ALL";
    return indexedCategories.some((c) => c._id === selectedCategoryId)
      ? selectedCategoryId
      : "ALL";
  }, [selectedCategoryId, indexedCategories]);

  const visibleCategories = useMemo(() => {
    if (activeCategoryId === "ALL") return indexedCategories;
    return indexedCategories.filter((c) => c._id === activeCategoryId);
  }, [indexedCategories, activeCategoryId]);

  const fbUrl = contactLinks?.facebook?.trim() || "";
  const zaloUrl = contactLinks?.zalo?.trim() || "";
  const hasContactCta = Boolean(fbUrl || zaloUrl);

  return (
    <ConfigProvider theme={USER_ANTD_THEME}>
      <div className="user-theme">
        <PublicNavHeader activeTab="makeup-pricing" />

        {/* Subpage Hero đồng bộ tuyệt đối với trang Feedback & Chính sách */}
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
          }}
        >
          <EditorialSubpageBg />

          <div className="user-hero-content">
            <span className="user-hero-eyebrow user-reveal user-reveal-delay-1">
              EMISA MAKEUP STUDIO
            </span>

            <h1
              className="user-hero-title user-reveal user-reveal-delay-2"
              style={{
                fontSize: isMobile
                  ? "clamp(32px, 9.2vw, 44px)"
                  : "clamp(48px, 5.4vw, 72px)",
              }}
            >
              GIÁ DỊCH VỤ MAKEUP
            </h1>

            {meta.subtitle?.trim() && (
              <p
                className="user-hero-subtitle user-reveal user-reveal-delay-3"
                style={{
                  fontSize: isMobile ? 13.5 : 15.5,
                  marginTop: isMobile ? 16 : 20,
                  marginBottom: 0,
                  maxWidth: 620,
                  marginLeft: "auto",
                  marginRight: "auto",
                }}
              >
                {meta.subtitle}
              </p>
            )}
          </div>
        </section>

        {/* Full-Width Kinetic Marquee riêng cho Dịch vụ Makeup */}
        <KineticMarquee
          segments={MAKEUP_MARQUEE_SEGMENTS}
          ariaLabel="EMISA Makeup Studio services"
        />

        {/* Nội dung chính: Thanh lọc nhanh hạng mục + Bảng giá Editorial */}
        <main
          className="user-main-canvas is-subpage"
          style={{
            position: "relative",
            zIndex: 3,
            maxWidth: "var(--user-container, 1240px)",
            margin: "0 auto",
            padding: isMobile ? "24px 12px 30px" : "44px 24px 40px",
            minHeight: "48vh",
          }}
        >
          {/* Bộ lọc nhanh theo từng hạng mục (khi có từ 2 hạng mục trở lên) */}
          {!loading && indexedCategories.length > 1 && (
            <div
              className="feedback-filter-bar user-reveal"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: isMobile ? "flex-start" : "center",
                gap: 10,
                overflowX: "auto",
                paddingBottom: 6,
                marginBottom: isMobile ? 20 : 30,
                scrollbarWidth: "none",
                msOverflowStyle: "none",
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedCategoryId("ALL")}
                className={`user-feedback-pill ${activeCategoryId === "ALL" ? "is-active" : ""}`}
                style={{ fontSize: isMobile ? 12.5 : 13 }}
              >
                Tất cả bảng giá
              </button>

              {indexedCategories.map((cat) => {
                const isActive = activeCategoryId === cat._id;
                return (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat._id)}
                    className={`user-feedback-pill ${isActive ? "is-active" : ""}`}
                    style={{ fontSize: isMobile ? 12.5 : 13 }}
                  >
                    {cat.roman}. {cat.name}
                  </button>
                );
              })}
            </div>
          )}

          {loading ? (
            <Flex justify="center" style={{ padding: "88px 0" }}>
              <Spin size="large" />
            </Flex>
          ) : visibleCategories.length === 0 ? (
            <div style={{ textAlign: "center", padding: "76px 16px" }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background: "var(--white-pure)",
                  border: "1px solid var(--ink-line)",
                  color: "var(--ink-main)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  marginBottom: 14,
                }}
              >
                <TagsOutlined />
              </div>
              <Text
                style={{
                  color: "var(--ink-soft)",
                  fontSize: 15,
                  display: "block",
                  fontFamily: "var(--font-body)",
                }}
              >
                Bảng giá dịch vụ makeup đang được EMISA cập nhật.
              </Text>
            </div>
          ) : (
            <div key={activeCategoryId} className="user-makeup-wrap user-reveal">
              <article className="user-makeup-sheet">
                {/* Header thương hiệu trên bảng giá */}
                <header className="user-makeup-sheet-header">
                  <div className="user-makeup-sheet-brand">EMISA</div>
                  <div className="user-makeup-sheet-brand-sub">
                    MAKEUP STUDIO
                  </div>
                  <div className="user-makeup-sheet-rule" aria-hidden="true" />
                  <h2 className="user-makeup-sheet-title">
                    BẢNG GIÁ DỊCH VỤ MAKEUP
                  </h2>
                  {meta.subtitle?.trim() && (
                    <p className="user-makeup-sheet-intro">{meta.subtitle}</p>
                  )}
                </header>

                {/* Danh sách các hạng mục I, II, III... */}
                <div>
                  {visibleCategories.map((category) => {
                    const style = category.displayStyle || "list";
                    const items = category.items || [];

                    return (
                      <section
                        key={category._id}
                        className="user-makeup-section"
                      >
                        <div className="user-makeup-section-head">
                          <h3 className="user-makeup-section-title">
                            {category.roman}. {category.name}
                          </h3>
                          <span
                            className="user-makeup-section-line"
                            aria-hidden="true"
                          />
                        </div>

                        {style === "surcharge" ? (
                          <ul className="user-makeup-surcharge-list">
                            {items.map((item) => {
                              const formattedPrice = formatMakeupPrice(item);
                              const descLines = splitDescriptionLines(
                                item.description,
                              );
                              return (
                                <li
                                  key={item._id}
                                  className="user-makeup-surcharge-item"
                                >
                                  <span className="user-makeup-surcharge-name">
                                    {item.name}:
                                  </span>{" "}
                                  {formattedPrice && (
                                    <>
                                      <span className="user-makeup-surcharge-price">
                                        {formattedPrice}
                                      </span>
                                      {descLines.length > 0 ? " " : ""}
                                    </>
                                  )}
                                  {descLines.length > 0 && (
                                    <span className="user-makeup-surcharge-desc">
                                      {descLines.join(" ")}
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <div className="user-makeup-items">
                            {items.map((item, idx) => {
                              const formattedPrice = formatMakeupPrice(item);
                              const descLines = splitDescriptionLines(
                                item.description,
                              );
                              const isNumbered = style === "numbered";

                              return (
                                <div
                                  key={item._id}
                                  className={`user-makeup-item ${isNumbered ? "is-numbered" : "is-list"}`}
                                >
                                  <div className="user-makeup-item-row">
                                    <div className="user-makeup-item-name-wrap">
                                      {isNumbered && (
                                        <span className="user-makeup-item-index">
                                          {idx + 1}.
                                        </span>
                                      )}
                                      <span className="user-makeup-item-name">
                                        {item.name}
                                      </span>
                                    </div>

                                    {formattedPrice && (
                                      <span className="user-makeup-item-price">
                                        {formattedPrice}
                                      </span>
                                    )}
                                  </div>

                                  {descLines.length > 0 && (
                                    <div className="user-makeup-item-desc">
                                      {descLines.map((line, lineIdx) => (
                                        <span
                                          key={lineIdx}
                                          className="user-makeup-item-desc-line"
                                        >
                                          {line}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {category.note?.trim() && (
                          <p className="user-makeup-section-note">
                            {category.note}
                          </p>
                        )}
                      </section>
                    );
                  })}
                </div>

                {/* Footer thương hiệu cuối bảng giá */}
                <footer className="user-makeup-sheet-footer">
                  <div className="user-makeup-sheet-footer-brand">
                    EMISA MAKEUP STUDIO
                  </div>
                  {meta.footerNote?.trim() && (
                    <p className="user-makeup-sheet-thanks">
                      {meta.footerNote}
                    </p>
                  )}
                </footer>
              </article>

              {/* Thanh CTA liên hệ đặt lịch makeup nhanh */}
              {hasContactCta && (
                <div className="user-makeup-cta-box">
                  <div>
                    <div className="user-makeup-cta-title">
                      Đặt lịch Makeup &amp; Tư vấn layout phù hợp
                    </div>
                    <div className="user-makeup-cta-sub">
                      Gửi ảnh layout hoặc kiểu tóc bạn mong muốn để EMISA tư vấn
                      và giữ lịch sớm nhé.
                    </div>
                  </div>

                  <div className="user-makeup-cta-actions">
                    {zaloUrl && (
                      <a
                        href={zaloUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="user-makeup-cta-btn is-primary"
                      >
                        <MessageOutlined />
                        <span>Nhắn Zalo ngay</span>
                      </a>
                    )}
                    {fbUrl && (
                      <a
                        href={fbUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="user-makeup-cta-btn is-outline"
                      >
                        <FacebookFilled />
                        <span>Inbox Facebook</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        <UserFooter contactLinks={contactLinks} />

        <FloatingContactWidget contactLinks={contactLinks} />
      </div>
    </ConfigProvider>
  );
}
