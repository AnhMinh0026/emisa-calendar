import { memo, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Row, Col, Typography, Grid } from "antd";
import {
  CalendarOutlined,
  FireFilled,
  ArrowRightOutlined,
  SearchOutlined,
  FileImageOutlined,
} from "@ant-design/icons";
import { fmtMoney } from "../../utils/formatters";
import TiltCard from "./TiltCard";
import MagneticButton from "./MagneticButton";

const { Title, Text } = Typography;

/**
 * Chuẩn hóa chuỗi tiếng Việt không dấu để tìm kiếm chính xác cả khi gõ không dấu
 */
const normalizeText = (str = "") =>
  String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

/**
 * Định dạng thông minh danh sách tháng khai giảng để KHÔNG BAO GIỜ bị tràn dòng
 */
const formatMonthSummary = (monthKeys) => {
  if (!monthKeys || monthKeys.length === 0) return null;

  const uniqueSorted = [...new Set(monthKeys)].sort((a, b) => {
    const [mA, yA] = String(a).split("/").map(Number);
    const [mB, yB] = String(b).split("/").map(Number);
    return yA !== yB ? yA - yB : mA - mB;
  });

  const parsed = uniqueSorted.map((mk) => {
    const [mmRaw, yyyyRaw] = String(mk).split("/");
    const mNum = Number(mmRaw);
    const yNum = Number(yyyyRaw);
    return {
      raw: mk,
      mm: mmRaw || mk,
      yyyy: yyyyRaw || "",
      absIndex:
        !Number.isNaN(mNum) && !Number.isNaN(yNum)
          ? yNum * 12 + (mNum - 1)
          : null,
    };
  });

  const years = [...new Set(parsed.map((p) => p.yyyy).filter(Boolean))];
  const sameYear = years.length === 1;
  const fullTooltip = parsed.map((p) => `Tháng ${p.raw}`).join(", ");

  const isConsecutive =
    parsed.length >= 2 &&
    parsed.every((p, idx) =>
      idx === 0
        ? p.absIndex !== null
        : p.absIndex !== null &&
          parsed[idx - 1].absIndex !== null &&
          p.absIndex === parsed[idx - 1].absIndex + 1,
    );

  if (
    isConsecutive &&
    (parsed.length >= 4 || (!sameYear && parsed.length >= 3))
  ) {
    return {
      mode: "range",
      first: parsed[0],
      last: parsed[parsed.length - 1],
      sameYear,
      year: sameYear ? years[0] : null,
      total: parsed.length,
      fullTooltip,
    };
  }

  if (parsed.length >= 4 || (!sameYear && parsed.length >= 3)) {
    return {
      mode: "truncated",
      visibleItems: parsed.slice(0, 2),
      extraCount: parsed.length - 2,
      sameYear,
      year: sameYear ? years[0] : null,
      total: parsed.length,
      fullTooltip,
    };
  }

  return {
    mode: "list",
    items: parsed,
    sameYear,
    year: sameYear ? years[0] : null,
    total: parsed.length,
    fullTooltip,
  };
};

/**
 * Thẻ Khóa học Duotone Modern Luxury (#FFF0DC trên nền #790B13)
 * Tích hợp hiệu ứng 3D Tilt + Glare Sheen + Thumbnail Zoom + Magnetic CTA Button
 */
const CourseCard = memo(function CourseCard({
  campaign,
  monthKeys,
  onSelect,
  onOpenDetail,
  isMobile,
  index,
}) {
  const monthInfo = formatMonthSummary(monthKeys);
  const hasThumbnail = Boolean(campaign.thumbnailUrl?.trim());
  const hasVisibleDetail =
    !campaign.isDetailHidden &&
    Array.isArray(campaign.detailImages) &&
    campaign.detailImages.some((img) => Boolean(img?.url?.trim()));

  const specs = [
    campaign.price != null
      ? {
          key: "price",
          label: "Học phí",
          value: fmtMoney(campaign.price),
          highlight: true,
        }
      : null,
    campaign.totalSessions != null
      ? {
          key: "sessions",
          label: "Thời lượng",
          value: `${campaign.totalSessions} buổi`,
          highlight: false,
        }
      : null,
    campaign.classSize?.trim()
      ? {
          key: "classSize",
          label: "Quy mô lớp",
          value: campaign.classSize.trim(),
          highlight: false,
        }
      : null,
  ].filter(Boolean);

  return (
    <div
      className="user-card-stagger"
      style={{
        height: "100%",
        animationDelay: `${Math.min(index, 8) * 75}ms`,
      }}
    >
      <TiltCard maxTilt={4.2} maxLift={6}>
        <article
          id={`home-course-card-${campaign._id}`}
          className="user-course-card"
        >
          <div className="user-course-card-inner">
            {/* Khung ảnh bìa có viền bo kiểu gallery để ảnh màu hòa dịu với nền đỏ đô */}
            <div className="user-course-thumb-frame">
              <div
                className="user-course-thumb-box"
                style={{
                  background: hasThumbnail
                    ? "#F4F6F8"
                    : "linear-gradient(135deg, #111217 0%, #262833 100%)",
                }}
              >
                {/* Badge HOT monochrome đặt gọn trong góc ảnh */}
                {campaign.isHot && (
                  <span className="user-hot-pill" aria-label="Khóa học nổi bật">
                    <FireFilled style={{ fontSize: 10 }} />
                    <span>HOT</span>
                  </span>
                )}

                {hasThumbnail ? (
                  <img
                    src={campaign.thumbnailUrl}
                    alt={campaign.title}
                    loading="lazy"
                    className="user-course-thumb"
                  />
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 20,
                      textAlign: "center",
                      color: "var(--ice-main)",
                    }}
                  >
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 14,
                        background: "rgba(223, 229, 235, 0.12)",
                        border: "1px solid rgba(223, 229, 235, 0.25)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 20,
                        color: "var(--ice-main)",
                        marginBottom: 10,
                      }}
                    >
                      <CalendarOutlined />
                    </div>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        letterSpacing: "0.22em",
                        textTransform: "uppercase",
                        color: "rgba(223, 229, 235, 0.8)",
                      }}
                    >
                      EMISA COURSE
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Nội dung chi tiết khóa học */}
            <div
              className="user-course-card-body"
              style={{
                padding: isMobile ? "15px 16px 18px" : "18px 20px 20px",
                display: "flex",
                flexDirection: "column",
                flex: 1,
                justifyContent: "space-between",
              }}
            >
              <div>
                {/* Tiêu đề khóa học */}
                <Title
                  level={4}
                  className="user-course-card-title"
                  style={{
                    margin: 0,
                    fontSize: isMobile ? 16.5 : 17.5,
                    fontWeight: 800,
                    color: "#111217",
                    letterSpacing: "-0.02em",
                    lineHeight: 1.35,
                    fontFamily: "var(--font-body)",
                  }}
                >
                  {campaign.title}
                </Title>

                {/* Thông số: Học phí · Thời lượng · Quy mô lớp */}
                {specs.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      flexWrap: "wrap",
                      rowGap: 10,
                      marginTop: isMobile ? 12 : 14,
                      paddingBottom: isMobile ? 12 : 14,
                      borderBottom: "1px solid rgba(17, 18, 23, 0.08)",
                    }}
                  >
                    {specs.map((spec, idx) => (
                      <div
                        key={spec.key}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flex:
                            spec.key === "classSize" ? "1 1 auto" : "0 0 auto",
                          minWidth: 0,
                        }}
                      >
                        {idx > 0 && (
                          <div
                            style={{
                              width: 1,
                              height: 24,
                              background: "rgba(17, 18, 23, 0.1)",
                              margin: isMobile ? "0 11px" : "0 14px",
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 11,
                              fontWeight: 500,
                              color: "rgba(17, 18, 23, 0.55)",
                              lineHeight: 1.25,
                              marginBottom: 3,
                            }}
                          >
                            {spec.label}
                          </div>
                          <div
                            style={{
                              fontSize: spec.highlight
                                ? isMobile
                                  ? 15.5
                                  : 16.5
                                : isMobile
                                  ? 13
                                  : 13.5,
                              fontWeight: spec.highlight ? 800 : 700,
                              color: "#111217",
                              letterSpacing: spec.highlight
                                ? "-0.02em"
                                : "-0.01em",
                              lineHeight: 1.25,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                            title={spec.value}
                          >
                            {spec.value}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Mô tả ngắn */}
                {campaign.description?.trim() && (
                  <Text
                    style={{
                      display: "-webkit-box",
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                      color: "rgba(17, 18, 23, 0.75)",
                      fontSize: isMobile ? 12.5 : 13,
                      lineHeight: 1.62,
                      marginTop: isMobile ? 12 : 14,
                      fontFamily: "var(--font-body)",
                    }}
                  >
                    {campaign.description}
                  </Text>
                )}
              </div>

              {/* Footer 2 hàng tách biệt:
                  - Hàng 1: Khai giảng & các tháng
                  - Hàng 2: Nút "Chi tiết khóa" kế bên nút "Xem lịch" */}
              <div
                style={{
                  marginTop: isMobile ? 16 : 18,
                  paddingTop: isMobile ? 12 : 14,
                  borderTop: "1px solid rgba(17, 18, 23, 0.08)",
                  display: "flex",
                  flexDirection: "column",
                  gap: isMobile ? 11 : 12,
                }}
              >
                {/* Hàng 1 riêng: Khai giảng + Tháng */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    gap: 10,
                    minWidth: 0,
                  }}
                  title={monthInfo?.fullTooltip || undefined}
                >
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 500,
                      color: "rgba(17, 18, 23, 0.56)",
                      lineHeight: 1.25,
                      flexShrink: 0,
                    }}
                  >
                    Khai giảng
                  </span>

                  <div style={{ minWidth: 0, textAlign: "right" }}>
                    {!monthInfo ? (
                      <div
                        style={{
                          fontSize: isMobile ? 12.5 : 13,
                          color: "rgba(17, 18, 23, 0.62)",
                          fontWeight: 500,
                          lineHeight: 1.3,
                        }}
                      >
                        Đang cập nhật lịch
                      </div>
                    ) : monthInfo.mode === "range" ? (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: isMobile ? 12.5 : 13,
                          lineHeight: 1.3,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          maxWidth: "100%",
                        }}
                      >
                        <span style={{ color: "#111217", fontWeight: 700 }}>
                          Tháng{" "}
                          {monthInfo.sameYear
                            ? `${monthInfo.first.mm} – ${monthInfo.last.mm}`
                            : `${monthInfo.first.raw} – ${monthInfo.last.raw}`}
                        </span>
                        {monthInfo.sameYear && monthInfo.year && (
                          <span
                            style={{
                              color: "rgba(17, 18, 23, 0.55)",
                              fontWeight: 500,
                              fontSize: 12,
                            }}
                          >
                            /{monthInfo.year}
                          </span>
                        )}
                      </div>
                    ) : monthInfo.mode === "truncated" ? (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: isMobile ? 12.5 : 13,
                          lineHeight: 1.3,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          maxWidth: "100%",
                        }}
                      >
                        <span
                          style={{
                            color: "#111217",
                            fontWeight: 700,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          Tháng{" "}
                          {monthInfo.visibleItems.map((item, idx) => (
                            <span key={item.raw}>
                              {monthInfo.sameYear ? item.mm : item.raw}
                              {idx < monthInfo.visibleItems.length - 1 && (
                                <span
                                  style={{
                                    color: "rgba(17, 18, 23, 0.36)",
                                    fontWeight: 400,
                                    margin: "0 4px",
                                  }}
                                >
                                  ·
                                </span>
                              )}
                            </span>
                          ))}
                          {monthInfo.sameYear && monthInfo.year && (
                            <span
                              style={{
                                color: "rgba(17, 18, 23, 0.55)",
                                fontWeight: 500,
                                marginLeft: 3,
                                fontSize: 12,
                              }}
                            >
                              /{monthInfo.year}
                            </span>
                          )}
                        </span>
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: "#111217",
                            background: "#DFE5EB",
                            padding: "1px 7px",
                            borderRadius: 999,
                            flexShrink: 0,
                          }}
                        >
                          +{monthInfo.extraCount}
                        </span>
                      </div>
                    ) : (
                      <div
                        style={{
                          fontSize: isMobile ? 12.5 : 13,
                          lineHeight: 1.3,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        <span style={{ color: "#111217", fontWeight: 700 }}>
                          Tháng{" "}
                          {monthInfo.items.map((item, idx) => (
                            <span key={item.raw}>
                              {item.mm}
                              {!monthInfo.sameYear && item.yyyy
                                ? `/${item.yyyy}`
                                : ""}
                              {idx < monthInfo.items.length - 1 && (
                                <span
                                  style={{
                                    color: "rgba(17, 18, 23, 0.36)",
                                    fontWeight: 400,
                                    margin: "0 4px",
                                  }}
                                >
                                  ·
                                </span>
                              )}
                            </span>
                          ))}
                        </span>
                        {monthInfo.sameYear && monthInfo.year && (
                          <span
                            style={{
                              color: "rgba(17, 18, 23, 0.55)",
                              fontWeight: 500,
                              marginLeft: 3,
                              fontSize: 12,
                            }}
                          >
                            /{monthInfo.year}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Hàng 2 riêng: Nút Chi tiết khóa (ẩn nếu admin ẩn hoặc chưa có ảnh) kế bên nút Xem lịch */}
                <div
                  className={`user-course-card-actions ${hasVisibleDetail ? "" : "is-single"}`}
                >
                  {hasVisibleDetail && (
                    <button
                      type="button"
                      className="user-cta-btn-secondary"
                      onClick={() => onOpenDetail(campaign._id)}
                      id={`btn-course-detail-${campaign._id}`}
                    >
                      <FileImageOutlined style={{ fontSize: 13 }} />
                      <span>Chi tiết khóa</span>
                    </button>
                  )}

                  <MagneticButton
                    className="user-cta-btn"
                    onClick={() => onSelect(campaign._id)}
                    strength={0.22}
                    maxOffset={5}
                    style={{
                      width: "100%",
                      padding: isMobile ? "0 12px" : "0 14px",
                      fontSize: isMobile ? 12.5 : 13,
                    }}
                  >
                    <span>Xem lịch</span>
                    <span className="user-cta-btn-arrow" aria-hidden="true">
                      <ArrowRightOutlined />
                    </span>
                  </MagneticButton>
                </div>
              </div>
            </div>
          </div>
        </article>
      </TiltCard>
    </div>
  );
});

/**
 * Lưới danh sách Khóa học trên nền đỏ rượu vang #790B13 (3 cột Desktop, 2 Tablet, 1 Mobile)
 */
const CourseCardGrid = memo(function CourseCardGrid({
  campaignList,
  grouped,
  searchQuery = "",
  onSelectCampaign,
}) {
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  const handleOpenDetail = useCallback(
    (campaignId) => {
      if (!campaignId) return;
      navigate(`/course/${campaignId}/detail`);
    },
    [navigate],
  );

  const filteredCampaigns = useMemo(() => {
    if (!campaignList) return [];
    const kw = normalizeText(searchQuery);
    if (!kw) return campaignList;
    return campaignList.filter((c) => normalizeText(c.title).includes(kw));
  }, [campaignList, searchQuery]);

  if (!campaignList || campaignList.length === 0) {
    return (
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
          <CalendarOutlined />
        </div>
        <Text
          style={{
            color: "var(--ink-soft)",
            fontSize: 15,
            display: "block",
            fontFamily: "var(--font-body)",
          }}
        >
          Hiện chưa có khóa học nào đang mở lịch khai giảng.
        </Text>
      </div>
    );
  }

  // Desktop: 3 cột (lg={8}); Tablet: 2 cột (sm={12}, md={12}); Mobile: 1 cột (xs={24})
  const colProps =
    filteredCampaigns.length === 1
      ? { xs: 24, sm: 20, md: 14, lg: 10, xl: 9 }
      : filteredCampaigns.length === 2
        ? { xs: 24, sm: 12, md: 12, lg: 10, xl: 9 }
        : { xs: 24, sm: 12, md: 12, lg: 8, xl: 8 };

  if (filteredCampaigns.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "64px 16px" }}>
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: "50%",
            background: "var(--white-pure)",
            border: "1px solid var(--ink-line)",
            color: "var(--ink-main)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
            marginBottom: 14,
          }}
        >
          <SearchOutlined />
        </div>
        <Text
          style={{
            color: "var(--ink-main)",
            fontSize: 16,
            fontWeight: 700,
            display: "block",
            fontFamily: "var(--font-body)",
          }}
        >
          Không tìm thấy khóa học phù hợp
        </Text>
        <Text
          style={{
            color: "var(--ink-muted)",
            fontSize: 13.5,
            display: "block",
            marginTop: 6,
            fontFamily: "var(--font-body)",
          }}
        >
          Không có khóa học nào khớp với từ khóa &ldquo;{searchQuery.trim()}&rdquo;
        </Text>
      </div>
    );
  }

  return (
    <div className="user-courses-ambient">
      <Row
        gutter={[
          { xs: 18, sm: 22, md: 28, lg: 32, xl: 36, xxl: 40 },
          { xs: 20, sm: 24, md: 28, lg: 32, xl: 36, xxl: 40 },
        ]}
        justify={filteredCampaigns.length <= 2 ? "center" : "start"}
        style={{ position: "relative", zIndex: 1 }}
      >
        {filteredCampaigns.map((campaign, index) => {
          const campaignGroup = grouped[campaign._id];
          const monthKeys = campaignGroup
            ? Object.keys(campaignGroup.months).sort()
            : (campaign.months ?? []);

          return (
            <Col key={campaign._id} {...colProps}>
              <CourseCard
                campaign={campaign}
                monthKeys={monthKeys}
                onSelect={onSelectCampaign}
                onOpenDetail={handleOpenDetail}
                isMobile={isMobile}
                index={index}
              />
            </Col>
          );
        })}
      </Row>
    </div>
  );
});

export default CourseCardGrid;
