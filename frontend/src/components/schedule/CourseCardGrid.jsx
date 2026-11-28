import { memo, useMemo, useState } from "react";
import { Row, Col, Typography, Flex, Grid, Input } from "antd";
import {
  ArrowRightOutlined,
  CalendarOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { T } from "../../constants";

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
 * Rút gọn danh sách tháng ['09/2026', '10/2026', '11/2026', '12/2026']
 * thành dạng ngắn gọn trên 1 dòng: Tháng 09 · 10 · 11 · 12 /2026
 */
const formatMonthList = (monthKeys) => {
  if (!monthKeys || monthKeys.length === 0) return null;

  const sorted = [...monthKeys].sort((a, b) => {
    const [mA, yA] = String(a).split("/").map(Number);
    const [mB, yB] = String(b).split("/").map(Number);
    return yA !== yB ? yA - yB : mA - mB;
  });

  const parsed = sorted.map((mk) => {
    const [mm, yyyy] = String(mk).split("/");
    return { raw: mk, mm: mm || mk, yyyy: yyyy || "" };
  });

  const years = [...new Set(parsed.map((p) => p.yyyy).filter(Boolean))];
  const sameYear = years.length === 1;

  return { items: parsed, sameYear, year: sameYear ? years[0] : null };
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
  const monthInfo = formatMonthList(monthKeys);
  const hasThumbnail = Boolean(campaign.thumbnailUrl?.trim());

  return (
    <div
      id={`home-course-card-${campaign._id}`}
      onClick={() => onSelect(campaign._id)}
      className="home-course-card"
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: isMobile ? 18 : 20,
        background: T.white,
        border: `1px solid ${T.gray2}`,
        overflow: "hidden",
        cursor: "pointer",
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.04)",
        transition: "all 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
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
          {/* Hàng 1: Tên khóa học + Nút mũi tên */}
          <Flex justify="space-between" align="flex-start" gap={12}>
            <Title
              level={4}
              style={{
                margin: 0,
                fontSize: isMobile ? 17 : 18.5,
                fontWeight: 700,
                color: T.black,
                letterSpacing: -0.35,
                lineHeight: 1.35,
                flex: 1,
              }}
            >
              {campaign.title}
            </Title>

            <div
              className="home-course-card-arrow"
              style={{
                width: isMobile ? 30 : 32,
                height: isMobile ? 30 : 32,
                borderRadius: "50%",
                background: "#F4F4F6",
                color: T.black,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                marginTop: 1,
                transition: "all 0.22s ease",
              }}
            >
              <ArrowRightOutlined style={{ fontSize: 12 }} />
            </div>
          </Flex>

          {/* Hàng 2: Mô tả chi tiết */}
          {campaign.description?.trim() && (
            <Text
              style={{
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                color: "#6E6E73",
                fontSize: isMobile ? 13 : 13.8,
                lineHeight: 1.55,
                marginTop: 8,
              }}
            >
              {campaign.description}
            </Text>
          )}
        </div>

        {/* Hàng 3: Lịch khai giảng & Nút xem lịch */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            marginTop: isMobile ? 14 : 18,
            paddingTop: isMobile ? 12 : 14,
            borderTop: "1px solid #F2F2F7",
            fontSize: isMobile ? 12.5 : 13,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              minWidth: 0,
              flex: 1,
            }}
          >
            {monthInfo ? (
              <>
                <span style={{ color: T.gray3, marginRight: 5 }}>
                  Khai giảng:
                </span>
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
                      color: T.gray3,
                      fontWeight: 400,
                      marginLeft: 3,
                      fontSize: isMobile ? 12 : 12.5,
                    }}
                  >
                    /{monthInfo.year}
                  </span>
                )}
              </>
            ) : (
              <span style={{ color: T.gray3 }}>Đang cập nhật lịch</span>
            )}
          </div>

          <span
            className="home-course-card-cta-text"
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: T.black,
              flexShrink: 0,
            }}
          >
            Xem lịch
          </span>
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
  onSelectCampaign,
}) {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;
  const [searchQuery, setSearchQuery] = useState("");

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
    <div style={{ paddingTop: isMobile ? 16 : 28 }}>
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
          Chọn khóa học bạn quan tâm để xem lịch học chi tiết
        </Text>
      </div>

      {/* Thanh tìm kiếm tên khóa học — Sticky trên Mobile nối liền khít ngay dưới tiêu đề lớn LỊCH HỌC */}
      <div
        className="home-course-search-sticky"
        style={
          isMobile
            ? {
                position: "sticky",
                top: 57,
                zIndex: 19,
                margin: "0 -20px 16px",
                padding: "6px 20px 12px",
                background: `${T.white}f5`,
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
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
