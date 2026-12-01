import { memo, useMemo, useState } from "react";
import { Row, Col, Typography, Grid, Input } from "antd";
import { CalendarOutlined, SearchOutlined, FireFilled } from "@ant-design/icons";
import { T } from "../../constants";
import { fmtMoney } from "../../utils/formatters";
import DanceCatLottie from "./DanceCatLottie";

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
 * dù khóa học có 1 tháng hay 10–12 tháng:
 *  - 1–3 tháng cùng năm:   Tháng 09 · 10 · 11 /2026
 *  - 2 tháng khác năm:     Tháng 12/2026 · 01/2027
 *  - Liên tiếp (>= 4 tháng, hoặc >= 3 tháng khác năm):
 *      + Cùng năm:         Tháng 01 – 10 /2027
 *      + Khác năm:         Tháng 10/2026 – 07/2027
 *  - Không liên tiếp nhiều tháng:
 *      + Hiện 2 tháng đầu + badge "+N tháng"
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
      absIndex: !Number.isNaN(mNum) && !Number.isNaN(yNum) ? yNum * 12 + (mNum - 1) : null,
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

  // Trường hợp nhiều tháng liên tiếp -> rút gọn thành khoảng "Tháng 01 – 10 /2027"
  if (isConsecutive && (parsed.length >= 4 || (!sameYear && parsed.length >= 3))) {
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

  // Trường hợp nhiều tháng không liên tiếp -> hiện tối đa 2 tháng đầu + "+N tháng"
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

  // 1–3 tháng gọn gàng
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
 * Thẻ Khóa học (Course Card) kèm Thumbnail hiển thị trực tiếp ngoài trang chủ
 */
const CourseCard = memo(function CourseCard({
  campaign,
  monthKeys,
  onSelect,
  isMobile,
}) {
  const monthInfo = formatMonthSummary(monthKeys);
  const hasThumbnail = Boolean(campaign.thumbnailUrl?.trim());

  return (
    <div
      id={`home-course-card-${campaign._id}`}
      className="home-course-card"
      style={{
        height: "100%",
        position: "relative",
        borderRadius: isMobile ? 18 : 20,
        background: T.white,
        border: `1px solid ${T.gray2}`,
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.04)",
        transition: "all 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* Ruy-băng cắt góc chéo 3D nổi bật tràn mép góc trên phải */}
      {campaign.isHot && (
        <div className="course-hot-ribbon-wrap" aria-label="Khóa học nổi bật">
          <div className="course-hot-badge">
            <span className="course-hot-badge-content">
              <FireFilled className="course-hot-badge-icon" />
              <span className="course-hot-badge-text">HOT</span>
            </span>
          </div>
        </div>
      )}

      {/* Lớp nội dung bên trong giữ overflow: hidden để bo góc ảnh & hiệu ứng sheen */}
      <div
        className="home-course-card-inner"
        style={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          borderRadius: "inherit",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* Phần Ảnh Bìa (Thumbnail) */}
        <div
          className="home-course-card-thumb-wrap"
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: "16 / 10",
            background: hasThumbnail
              ? "#F5F5F7"
              : "linear-gradient(135deg, #1D1D1F 0%, #3A3A3C 100%)",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          {hasThumbnail ? (
          <img
            src={campaign.thumbnailUrl}
            alt={campaign.title}
            loading="lazy"
            className="home-course-card-thumb"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        ) : (
          /* Fallback sang trọng nếu khóa học chưa up ảnh thumbnail */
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
              color: "rgba(255, 255, 255, 0.85)",
              background:
                "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.12) 0%, transparent 60%), linear-gradient(135deg, #1D1D1F 0%, #2C2C2E 100%)",
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                background: "rgba(255, 255, 255, 0.12)",
                backdropFilter: "blur(8px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                color: "#FFFFFF",
                marginBottom: 10,
              }}
            >
              <CalendarOutlined />
            </div>
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: 1.2,
                textTransform: "uppercase",
                color: "rgba(255, 255, 255, 0.7)",
              }}
            >
              EMISA COURSE
            </span>
          </div>
        )}
      </div>

      {/* Phần Nội dung khóa học */}
      <div
        style={{
          padding: isMobile ? "16px 16px 18px" : "20px 22px 22px",
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "space-between",
        }}
      >
        <div>
          {/* Hàng 1: Tên khóa học gọn gàng toàn chiều ngang */}
          <Title
            level={4}
            style={{
              margin: 0,
              fontSize: isMobile ? 17.5 : 19,
              fontWeight: 700,
              color: T.black,
              letterSpacing: -0.35,
              lineHeight: 1.35,
            }}
          >
            {campaign.title}
          </Title>

          {/* Hàng 2: Thông số khóa học kiểu Typography tối giản (không icon, không khung hộp lồng nhau) */}
          {(() => {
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

            if (specs.length === 0) return null;

            return (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  rowGap: 10,
                  marginTop: isMobile ? 12 : 14,
                  paddingBottom: isMobile ? 12 : 14,
                  borderBottom: "1px solid #F2F2F7",
                }}
              >
                {specs.map((spec, idx) => (
                  <div
                    key={spec.key}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      flex:
                        spec.key === "classSize"
                          ? "1 1 auto"
                          : "0 0 auto",
                      minWidth: 0,
                    }}
                  >
                    {idx > 0 && (
                      <div
                        style={{
                          width: 1,
                          height: 26,
                          background: "#ECECEE",
                          margin: isMobile ? "0 12px" : "0 16px",
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 500,
                          color: "#8E8E93",
                          lineHeight: 1.25,
                          marginBottom: 3,
                          letterSpacing: 0.1,
                        }}
                      >
                        {spec.label}
                      </div>
                      <div
                        style={{
                          fontSize: spec.highlight
                            ? isMobile
                              ? 16
                              : 17
                            : isMobile
                              ? 13.5
                              : 14,
                          fontWeight: spec.highlight ? 700 : 600,
                          color: T.black,
                          letterSpacing: spec.highlight ? -0.4 : -0.2,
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
            );
          })()}

          {/* Hàng 3: Mô tả chi tiết */}
          {campaign.description?.trim() && (
            <Text
              style={{
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                color: "#6E6E73",
                fontSize: isMobile ? 13 : 13.5,
                lineHeight: 1.6,
                marginTop: isMobile ? 12 : 14,
              }}
            >
              {campaign.description}
            </Text>
          )}
        </div>

        {/* Hàng 4: Khai giảng (tự rút gọn thông minh khi có nhiều tháng) & Nút Xem lịch gọn tinh tế */}
        <div
          style={{
            marginTop: isMobile ? 16 : 18,
            paddingTop: isMobile ? 12 : 14,
            borderTop: "1px solid #F2F2F7",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div
            style={{ minWidth: 0, flex: 1 }}
            title={monthInfo?.fullTooltip || undefined}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: "#8E8E93",
                lineHeight: 1.2,
                marginBottom: 3,
              }}
            >
              Khai giảng
            </div>

            {!monthInfo ? (
              <div
                style={{
                  fontSize: isMobile ? 12.5 : 13,
                  color: T.gray3,
                  lineHeight: 1.3,
                }}
              >
                Đang cập nhật lịch
              </div>
            ) : monthInfo.mode === "range" ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: isMobile ? 13 : 13.5,
                  lineHeight: 1.3,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                <span style={{ color: T.black, fontWeight: 600 }}>
                  Tháng{" "}
                  {monthInfo.sameYear
                    ? `${monthInfo.first.mm} – ${monthInfo.last.mm}`
                    : `${monthInfo.first.raw} – ${monthInfo.last.raw}`}
                </span>
                {monthInfo.sameYear && monthInfo.year && (
                  <span style={{ color: "#8E8E93", fontWeight: 400, fontSize: 12.5 }}>
                    /{monthInfo.year}
                  </span>
                )}
              </div>
            ) : monthInfo.mode === "truncated" ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: isMobile ? 13 : 13.5,
                  lineHeight: 1.3,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                }}
              >
                <span
                  style={{
                    color: T.black,
                    fontWeight: 600,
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
                            color: "#C7C7CC",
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
                        color: "#8E8E93",
                        fontWeight: 400,
                        marginLeft: 3,
                        fontSize: 12.5,
                      }}
                    >
                      /{monthInfo.year}
                    </span>
                  )}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: "#6E6E73",
                    background: "#F4F4F6",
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
                  fontSize: isMobile ? 13 : 13.5,
                  lineHeight: 1.3,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                <span style={{ color: T.black, fontWeight: 600 }}>
                  Tháng{" "}
                  {monthInfo.items.map((item, index) => (
                    <span key={item.raw}>
                      {item.mm}
                      {!monthInfo.sameYear && item.yyyy ? `/${item.yyyy}` : ""}
                      {index < monthInfo.items.length - 1 && (
                        <span
                          style={{
                            color: "#C7C7CC",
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
                      color: "#8E8E93",
                      fontWeight: 400,
                      marginLeft: 3,
                      fontSize: 12.5,
                    }}
                  >
                    /{monthInfo.year}
                  </span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="home-course-card-cta-btn"
            onClick={() => onSelect(campaign._id)}
            style={{
              flexShrink: 0,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              padding: isMobile ? "4px 14px 4px 6px" : "4px 16px 4px 7px",
              borderRadius: 999,
              background: "#FDF2F5",
              color: "#A85D6E",
              border: "1px solid #F3D5DC",
              fontSize: isMobile ? 12.5 : 13,
              fontWeight: 600,
              letterSpacing: -0.1,
              cursor: "pointer",
              lineHeight: 1.35,
              whiteSpace: "nowrap",
              transition: "all 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <DanceCatLottie size={isMobile ? 26 : 28} />
            <span>Xem lịch</span>
          </button>
        </div>
      </div>
      </div>
    </div>
  );
});

/**
 * Lưới danh sách Khóa học kèm Thumbnail hiển thị sẵn ngoài màn hình trang chủ (cả Mobile và PC)
 */
const CourseCardGrid = memo(function CourseCardGrid({
  campaignList,
  grouped,
  searchQuery: controlledSearch,
  onSearchChange,
  onSelectCampaign,
}) {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;
  const [internalSearch, setInternalSearch] = useState("");
  const searchQuery =
    controlledSearch !== undefined ? controlledSearch : internalSearch;
  const setSearchQuery = onSearchChange || setInternalSearch;

  const filteredCampaigns = useMemo(() => {
    if (!campaignList) return [];
    const kw = normalizeText(searchQuery);
    if (!kw) return campaignList;
    return campaignList.filter((c) => normalizeText(c.title).includes(kw));
  }, [campaignList, searchQuery]);

  if (!campaignList || campaignList.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "72px 16px" }}>
        <div style={{ fontSize: 38, marginBottom: 12 }}>📭</div>
        <Text style={{ color: T.gray3, fontSize: 15 }}>
          Hiện chưa có khóa học nào đang mở lịch khai giảng.
        </Text>
      </div>
    );
  }

  // Căn giữa đẹp mắt nếu chỉ có 1 hoặc 2 khóa học trên màn hình lớn
  const colProps =
    filteredCampaigns.length === 1
      ? { xs: 24, sm: 20, md: 14, lg: 10, xl: 9 }
      : filteredCampaigns.length === 2
        ? { xs: 24, sm: 24, md: 12, lg: 11, xl: 10 }
        : { xs: 24, sm: 12, md: 12, lg: 8, xl: 8 };

  return (
    <div style={{ paddingTop: isMobile ? 6 : 8 }}>
      {/* Tiêu đề phụ hướng dẫn nhẹ nhàng (Cuộn đi khi lướt trên Mobile) */}
      <div
        style={{
          textAlign: "center",
          marginBottom: isMobile ? 6 : 16,
        }}
      >
        <Text
          style={{
            color: T.gray3,
            fontSize: isMobile ? 13.5 : 15,
            fontWeight: 500,
          }}
        >
          Chọn khóa học để xem lịch học chi tiết
        </Text>
      </div>

      {/* Thanh tìm kiếm tên khóa học — Sticky trên Mobile nối liền khít ngay dưới Header sticky */}
      <div
        className="home-course-search-sticky"
        style={
          isMobile
            ? {
              position: "sticky",
              top: 57,
              zIndex: 20,
              margin: "0 -20px 16px",
              padding: "8px 20px 12px",
              background: "rgba(255, 255, 255, 0.9)",
              backdropFilter: "blur(16px) saturate(160%)",
              WebkitBackdropFilter: "blur(16px) saturate(160%)",
              borderBottom: `1px solid ${T.gray1}`,
            }
            : {
              maxWidth: 420,
              margin: "0 auto 28px",
            }
        }
      >
        <Input
          id="input-search-home-course"
          allowClear
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm kiếm tên khóa học..."
          prefix={
            <SearchOutlined
              style={{ color: "#8E8E93", fontSize: 15, marginRight: 4 }}
            />
          }
          className="home-course-search-input"
          style={{
            height: isMobile ? 40 : 42,
            borderRadius: 999,
            background: "#F5F5F7",
            border: `1px solid ${searchQuery ? T.black : "transparent"}`,
            padding: "0 16px",
            fontSize: 14,
            boxShadow: searchQuery
              ? "0 4px 14px rgba(29, 29, 31, 0.06)"
              : "none",
            transition: "all 0.2s ease",
          }}
        />
      </div>

      {filteredCampaigns.length === 0 ? (
        <div style={{ textAlign: "center", padding: "56px 16px" }}>
          <div style={{ fontSize: 34, marginBottom: 10 }}>🔍</div>
          <Text
            style={{
              color: T.black,
              fontSize: 15,
              fontWeight: 600,
              display: "block",
            }}
          >
            Không tìm thấy khóa học phù hợp
          </Text>
          <Text
            style={{
              color: T.gray3,
              fontSize: 13.5,
              display: "block",
              marginTop: 4,
            }}
          >
            Không có khóa học nào khớp với từ khóa &ldquo;{searchQuery.trim()}&rdquo;
          </Text>
        </div>
      ) : (
        <Row
          gutter={[
            { xs: 16, sm: 18, md: 22, lg: 24 },
            { xs: 16, sm: 18, md: 22, lg: 24 },
          ]}
          justify={filteredCampaigns.length <= 2 ? "center" : "start"}
        >
          {filteredCampaigns.map((campaign) => {
            const campaignGroup = grouped[campaign._id];
            const monthKeys = campaignGroup
              ? Object.keys(campaignGroup.months).sort()
              : campaign.months ?? [];

            return (
              <Col key={campaign._id} {...colProps}>
                <CourseCard
                  campaign={campaign}
                  monthKeys={monthKeys}
                  onSelect={onSelectCampaign}
                  isMobile={isMobile}
                />
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
});

export default CourseCardGrid;
