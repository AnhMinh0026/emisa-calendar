import { useState, memo } from "react";
import {
  Card,
  Flex,
  Typography,
  Button,
  Modal,
  Empty,
  Grid,
  ConfigProvider,
} from "antd";
import {
  SwapOutlined,
  CheckOutlined,
  ArrowRightOutlined,
  BookOutlined,
  CalendarOutlined,
} from "@ant-design/icons";
import { T } from "../../constants";

const { Title, Text } = Typography;

/**
 * Rút gọn danh sách tháng ['09/2026', '10/2026', '11/2026', '12/2026']
 * thành dạng ngắn gọn trên 1 dòng duy nhất: Tháng 09 · 10 · 11 · 12 /2026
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
 * Thẻ hiển thị Khóa học đang xem & Modal chuyển đổi nhanh giữa các khóa học (Trang Admin)
 */
const CourseSelectorCard = memo(function CourseSelectorCard({
  campaigns,
  groupedData,
  activeCampaignId,
  onSelectCampaign,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  const matchedFromList = campaigns.find((c) => c._id === activeCampaignId);
  const activeCampObj = matchedFromList
    ? { ...(groupedData[activeCampaignId]?.campaign || {}), ...matchedFromList }
    : activeCampaignId
      ? groupedData[activeCampaignId]?.campaign
      : null;

  const currentCampaignTitle = activeCampObj?.title ?? "—";
  const activeGroup = activeCampaignId ? groupedData[activeCampaignId] : null;
  const activeSessions = activeGroup
    ? Object.values(activeGroup.months || {}).flatMap((m) => m.sessions || [])
    : [];
  const totalActiveSessions = activeSessions.length;
  const openActiveSessions = activeSessions.filter((s) => s.status === "open").length;
  const fullActiveSessions = activeSessions.filter((s) => s.status === "full").length;
  const activeMonthCount =
    activeCampObj?.months?.length || Object.keys(activeGroup?.months || {}).length;

  return (
    <>
      <Card
        size="small"
        style={{
          marginBottom: 16,
          borderRadius: 12,
          border: "1px solid #E2E8F0",
          background: "#FAFBFD",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
        }}
        styles={{ body: { padding: !screens.md ? "12px 14px" : "13px 18px" } }}
      >
        <Flex
          justify="space-between"
          align={!screens.md ? "stretch" : "center"}
          vertical={!screens.md}
          gap={!screens.md ? 10 : 20}
        >
          {/* ── Bên trái: Ảnh thumbnail + Tên khóa học ── */}
          <Flex align="center" gap={!screens.md ? 12 : 14} style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: !screens.md ? 54 : 64,
                height: !screens.md ? 40 : 44,
                borderRadius: 9,
                overflow: "hidden",
                flexShrink: 0,
                border: "1px solid #E2E8F0",
                background: "#F1F5F9",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {activeCampObj?.thumbnailUrl ? (
                <img
                  src={activeCampObj.thumbnailUrl}
                  alt={currentCampaignTitle}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              ) : (
                <BookOutlined style={{ color: "#64748B", fontSize: !screens.md ? 18 : 20 }} />
              )}
            </div>

            <div style={{ minWidth: 0, flex: 1 }}>
              <Flex align="center" gap={8} wrap="wrap" style={{ marginBottom: 2 }}>
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: "#64748B",
                    lineHeight: 1.3,
                  }}
                >
                  Khóa học đang xem
                </Text>
                {activeCampObj?.isHidden && (
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 500,
                      color: "#64748B",
                      background: "#F1F5F9",
                      padding: "1px 6px",
                      borderRadius: 5,
                      lineHeight: 1.35,
                    }}
                  >
                    Đang ẩn
                  </span>
                )}
              </Flex>

              <Title
                level={4}
                style={{
                  margin: 0,
                  color: "#0F172A",
                  fontWeight: 700,
                  lineHeight: 1.3,
                  letterSpacing: -0.3,
                  fontSize: !screens.md ? 16.5 : 18.5,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
                title={currentCampaignTitle}
              >
                {currentCampaignTitle}
              </Title>
            </div>
          </Flex>

          {/* ── Bên phải: Thông tin tổng hợp + Nút Đổi khóa học ── */}
          <Flex
            align={!screens.md ? "stretch" : "center"}
            vertical={!screens.md}
            gap={!screens.md ? 10 : 16}
            style={{ flexShrink: 0 }}
          >
            {activeCampObj && (
              <Flex
                align="center"
                gap={14}
                wrap="wrap"
                style={{
                  fontSize: 13,
                  color: "#64748B",
                  paddingTop: !screens.md ? 8 : 0,
                  borderTop: !screens.md ? "1px solid #EEF2F6" : "none",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    color: "#334155",
                    fontWeight: 600,
                  }}
                >
                  <CalendarOutlined style={{ fontSize: 12, color: "#94A3B8" }} />
                  {activeMonthCount} tháng · {totalActiveSessions} lớp
                </span>
                {openActiveSessions > 0 && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      fontWeight: 600,
                      color: "#15803D",
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: "#22C55E",
                      }}
                    />
                    {openActiveSessions} đang mở
                  </span>
                )}
                {fullActiveSessions > 0 && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      fontWeight: 600,
                      color: "#DC2626",
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: "#EF4444",
                      }}
                    />
                    {fullActiveSessions} đã đầy
                  </span>
                )}
              </Flex>
            )}

            {screens.md && activeCampObj && (
              <div
                style={{
                  width: 1,
                  height: 24,
                  background: "#E2E8F0",
                  flexShrink: 0,
                }}
              />
            )}

            <Button
              type="default"
              icon={<SwapOutlined />}
              onClick={() => setModalOpen(true)}
              id="btn-choose-course"
              className="admin-switch-course-btn"
              style={{
                flexShrink: 0,
                height: 36,
                padding: "0 15px",
                borderRadius: 9,
                fontWeight: 600,
                fontSize: 13,
                color: "#1E4DB7",
                borderColor: "#CBD5E1",
                background: "#FFFFFF",
                boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
                width: !screens.md ? "100%" : "auto",
              }}
            >
              Đổi khóa học
            </Button>
          </Flex>
        </Flex>
      </Card>

      <ConfigProvider theme={{ token: { colorPrimary: "#1E4DB7" } }}>
        <Modal
          open={modalOpen}
          onCancel={() => setModalOpen(false)}
          footer={null}
          width={isMobile ? "calc(100vw - 24px)" : 620}
          centered
          destroyOnHidden
          className="minimal-course-modal"
          style={
            isMobile
              ? { maxWidth: "calc(100vw - 24px)", margin: "0 auto" }
              : undefined
          }
          styles={{
            content: {
              borderRadius: isMobile ? 18 : 20,
              padding: isMobile ? "20px 14px 20px" : "26px 26px 28px",
              boxShadow: "0 24px 48px rgba(0, 0, 0, 0.12)",
            },
            header: {
              marginBottom: isMobile ? 14 : 18,
            },
            body: {
              paddingTop: 0,
            },
          }}
          title={
            <div style={{ paddingRight: 28 }}>
              <Title
                level={4}
                style={{
                  margin: 0,
                  color: T.black,
                  fontWeight: 700,
                  fontSize: isMobile ? 17.5 : 20,
                  letterSpacing: -0.4,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Chọn khóa học
              </Title>
              <Text
                style={{
                  color: T.gray3,
                  fontSize: isMobile ? 12.5 : 13.5,
                  fontWeight: 400,
                  display: "block",
                  marginTop: 2,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {isMobile
                  ? "Chạm vào khóa học để xem danh sách lớp theo tháng"
                  : "Chạm vào khóa học để xem và quản lý danh sách các lớp theo tháng"}
              </Text>
            </div>
          }
        >
          {campaigns.length === 0 ? (
            <Empty
              description="Chưa có khóa học nào."
              style={{ padding: "24px 0" }}
            />
          ) : (
            <div
              className="course-modal-list"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: isMobile ? 10 : 12,
                maxHeight: "70vh",
                overflowY: "auto",
                padding: "4px 2px",
              }}
            >
              {campaigns.map((camp) => {
                const isSelected = activeCampaignId === camp._id;
                const campGroup = groupedData[camp._id];

                const rawMonths =
                  camp.months?.length > 0
                    ? camp.months
                    : campGroup
                      ? Object.keys(campGroup.months)
                      : [];
                const monthInfo = formatMonthList(rawMonths);

                return (
                  <div
                    key={camp._id}
                    onClick={() => {
                      onSelectCampaign(camp._id);
                      setModalOpen(false);
                    }}
                    className={`course-modal-card admin-course-modal-card ${isSelected ? "selected" : ""}`}
                    style={{
                      padding: isMobile ? "14px 14px" : "16px 20px",
                      borderRadius: isMobile ? 14 : 16,
                      background: isSelected ? "#F4F8FF" : T.white,
                      border: isSelected
                        ? "1.5px solid #1E4DB7"
                        : `1px solid ${T.gray2}`,
                      cursor: "pointer",
                      transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                    }}
                  >
                    {/* Hàng 1: Thumbnail + Tên khóa học + Trạng thái Đang xem / Mũi tên */}
                    <Flex justify="space-between" align="center" gap={10}>
                      <Flex
                        align="center"
                        gap={10}
                        style={{ minWidth: 0, flex: 1 }}
                      >
                        <div
                          style={{
                            width: 44,
                            height: 32,
                            borderRadius: 7,
                            overflow: "hidden",
                            flexShrink: 0,
                            background: "linear-gradient(135deg, #1E4DB7 0%, #1A9BFC 100%)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: "1px solid #E2E8F0",
                          }}
                        >
                          {camp.thumbnailUrl ? (
                            <img
                              src={camp.thumbnailUrl}
                              alt={camp.title}
                              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                            />
                          ) : (
                            <BookOutlined style={{ color: "#FFFFFF", fontSize: 14 }} />
                          )}
                        </div>
                        <Text
                          strong
                          style={{
                            fontSize: isMobile ? 15 : 16,
                            color: isSelected ? "#1E4DB7" : T.black,
                            letterSpacing: -0.3,
                            lineHeight: 1.35,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {camp.title}
                        </Text>
                        {camp.isHidden && (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 500,
                              color: T.gray3,
                              background: "#F4F4F6",
                              padding: "1px 7px",
                              borderRadius: 6,
                              flexShrink: 0,
                            }}
                          >
                            Đang ẩn
                          </span>
                        )}
                      </Flex>

                      <Flex align="center" gap={8} style={{ flexShrink: 0 }}>
                        {isSelected && !isMobile && (
                          <span
                            style={{
                              fontSize: 11.5,
                              fontWeight: 600,
                              color: "#1E4DB7",
                              background: "#EBF3FE",
                              padding: "2px 9px",
                              borderRadius: 999,
                            }}
                          >
                            Đang xem
                          </span>
                        )}
                        <div
                          className="course-modal-card-arrow"
                          style={{
                            width: isMobile ? 26 : 28,
                            height: isMobile ? 26 : 28,
                            borderRadius: "50%",
                            background: isSelected ? "#1E4DB7" : "#F1F5F9",
                            color: isSelected ? T.white : "#1E4DB7",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            transition: "all 0.2s ease",
                          }}
                        >
                          {isSelected ? (
                            <CheckOutlined style={{ fontSize: 11 }} />
                          ) : (
                            <ArrowRightOutlined style={{ fontSize: 11 }} />
                          )}
                        </div>
                      </Flex>
                    </Flex>

                    {/* Hàng 2: Chỉ hiển thị các tháng đã tạo (Không hiển thị mô tả & các pill thừa) */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        marginTop: isMobile ? 9 : 11,
                        paddingTop: isMobile ? 8 : 10,
                        borderTop: "1px solid #F2F2F7",
                        fontSize: isMobile ? 12.5 : 13,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {monthInfo ? (
                        <>
                          <span style={{ color: T.black, fontWeight: 600 }}>
                            Tháng{" "}
                            {monthInfo.items.map((item, index) => (
                              <span key={item.raw}>
                                {item.mm}
                                {!monthInfo.sameYear && item.yyyy
                                  ? `/${item.yyyy}`
                                  : ""}
                                {index < monthInfo.items.length - 1 && (
                                  <span
                                    style={{
                                      color: "#C7C7CC",
                                      fontWeight: 400,
                                      margin: "0 5px",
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
                                marginLeft: 4,
                                fontSize: isMobile ? 12 : 12.5,
                              }}
                            >
                              /{monthInfo.year}
                            </span>
                          )}
                        </>
                      ) : (
                        <span style={{ color: T.gray3 }}>Chưa có tháng</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Modal>
      </ConfigProvider>
    </>
  );
});

export default CourseSelectorCard;
