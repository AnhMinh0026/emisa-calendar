/**
 * Tiện ích định dạng dùng chung cho tính năng Bảng giá dịch vụ Makeup (Public & Admin).
 */

export const DEFAULT_MAKEUP_META = {
  subtitle:
    'Vui lòng trao đổi trước về layout makeup và kiểu tóc mong muốn để EMISA tư vấn gói dịch vụ phù hợp.',
  footerNote: 'Cảm ơn bạn đã tin tưởng và lựa chọn EMISA. ♡',
};

export const DISPLAY_STYLE_META = {
  numbered: {
    label: 'Đánh số (1, 2, 3)',
    tagColor: 'blue',
    hint: 'Hiển thị đánh số thứ tự kèm mô tả chi tiết nhiều dòng (VD: I. MAKEUP SERVICES)',
  },
  list: {
    label: 'Danh sách chuẩn',
    tagColor: 'geekblue',
    hint: 'Hiển thị dạng hàng gọn 2 cột tên dịch vụ — giá tiền (VD: II. DỊCH VỤ ĐI KÈM)',
  },
  surcharge: {
    label: 'Phụ phí / Ghi chú',
    tagColor: 'gold',
    hint: 'Hiển thị dạng gạch đầu dòng tên phụ phí kèm mức giá/mô tả (VD: III. PHỤ PHÍ)',
  },
};

export const PRICE_TYPE_OPTIONS = [
  { value: 'fixed', label: 'Giá cố định' },
  { value: 'range', label: 'Khoảng giá (Từ – Đến)' },
  { value: 'custom', label: 'Tùy chỉnh / Không hiện giá' },
];

export const UNIT_SUGGESTIONS = ['', '/giờ', '/lịch hẹn', '/lần', '/người'];

const ROMAN_MAP = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

/**
 * Chuyển số nguyên dương sang chữ số La Mã (1 -> 'I', 2 -> 'II', 3 -> 'III', ...).
 */
export const toRomanNumeral = (num) => {
  let n = Math.max(1, Math.floor(Number(num) || 1));
  let result = '';
  for (const [val, symbol] of ROMAN_MAP) {
    while (n >= val) {
      result += symbol;
      n -= val;
    }
  }
  return result;
};

/**
 * Định dạng số tiền VNĐ dùng dấu chấm phân cách nghìn chuẩn tiếng Việt (600.000).
 */
export const formatVndNumber = (value) => {
  const n = Number(value);
  if (value === null || value === undefined || value === '' || !Number.isFinite(n)) {
    return '';
  }
  return Math.round(n).toLocaleString('vi-VN');
};

/**
 * Định dạng hiển thị giá của 1 dịch vụ makeup theo đúng bảng giá mẫu EMISA:
 * - fixed : "600.000 VNĐ" hoặc "80.000 VNĐ/giờ" hoặc "120.000 VNĐ/lịch hẹn"
 * - range : "850.000 – 1.500.000 VNĐ"
 * - custom: priceText (hoặc chuỗi rỗng nếu mục phụ phí chỉ hiển thị mô tả)
 */
export const formatMakeupPrice = (item) => {
  if (!item) return '';
  const unit = typeof item.unit === 'string' ? item.unit.trim() : '';

  if (item.priceType === 'fixed') {
    const formatted = formatVndNumber(item.price);
    if (!formatted) return '';
    return `${formatted} VNĐ${unit}`;
  }

  if (item.priceType === 'range') {
    const minStr = formatVndNumber(item.priceMin);
    const maxStr = formatVndNumber(item.priceMax);
    if (minStr && maxStr) {
      if (Number(item.priceMin) === Number(item.priceMax)) {
        return `${minStr} VNĐ${unit}`;
      }
      return `${minStr} – ${maxStr} VNĐ${unit}`;
    }
    if (minStr) return `Từ ${minStr} VNĐ${unit}`;
    if (maxStr) return `Đến ${maxStr} VNĐ${unit}`;
    return '';
  }

  const customText = typeof item.priceText === 'string' ? item.priceText.trim() : '';
  return customText ? `${customText}${unit}` : '';
};

/**
 * Tách mô tả nhiều dòng thành mảng các dòng hợp lệ (bỏ dòng trống dư thừa).
 */
export const splitDescriptionLines = (description) => {
  if (!description || typeof description !== 'string') return [];
  return description
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
};
