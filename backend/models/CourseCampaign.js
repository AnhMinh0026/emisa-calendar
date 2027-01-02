'use strict';

const mongoose = require('mongoose');

/**
 * Schema: CourseCampaigns
 *
 * Đại diện cho một "Khóa học" — cấp tổ chức cao nhất.
 * Mỗi CourseCampaign có thể kéo dài qua nhiều tháng và
 * chứa nhiều ClassSession (quan hệ 1-N).
 *
 * Ví dụ: "Khóa Hè Q3" có months: ['07/2026', '08/2026', '09/2026']
 */
const courseCampaignSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Tiêu đề khóa học là bắt buộc'],
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: '',
    },

    /** Học phí khóa học (VNĐ). VD: 899000, 2500000 */
    price: {
      type: Number,
      default: null,
      min: [0, 'Giá khóa học không thể âm'],
    },

    /** Số buổi học của khóa. VD: 4 */
    totalSessions: {
      type: Number,
      default: null,
      min: [1, 'Số buổi học phải lớn hơn hoặc bằng 1'],
    },

    /** Quy mô / số học viên trong 1 lớp. VD: '3-4 hv/lớp', '1 hv/lớp (Kèm riêng)' */
    classSize: {
      type: String,
      trim: true,
      default: '',
    },

    /**
     * months: Mảng các tháng của khóa học.
     * Định dạng chuỗi 'MM/YYYY' — dễ đọc, dễ so sánh.
     * Ví dụ: ['09/2026', '10/2026', '11/2026']
     *
     * Dùng làm danh sách whitelist để:
     *   1. Hiển thị Tab tháng trong SessionPage.
     *   2. Validate campaignMonth của ClassSession khi tạo/sửa.
     */
    months: {
      type: [String],
      required: [true, 'Khóa học phải có ít nhất một tháng'],
      validate: {
        validator: (arr) => {
          if (!Array.isArray(arr) || arr.length === 0) return false;
          // Mỗi phần tử phải đúng định dạng MM/YYYY
          return arr.every((m) => /^\d{2}\/\d{4}$/.test(m));
        },
        message: "months phải là mảng không rỗng, mỗi phần tử định dạng 'MM/YYYY' (VD: '09/2026')",
      },
    },

    isHidden: {
      type: Boolean,
      default: false,
    },

    /** Đánh dấu khóa học nổi bật (hiển thị nhãn HOT nổi ở góc thẻ ngoài trang chủ) */
    isHot: {
      type: Boolean,
      default: false,
    },

    thumbnailUrl: {
      type: String,
      trim: true,
      default: '',
    },

    thumbnailPublicId: {
      type: String,
      trim: true,
      default: '',
    },

    /** Danh sách ảnh thông tin chi tiết khóa học (PNG/JPG poster syllabus) */
    detailImages: {
      type: [
        {
          url: {
            type: String,
            required: [true, 'Đường dẫn ảnh chi tiết là bắt buộc'],
            trim: true,
          },
          publicId: {
            type: String,
            trim: true,
            default: '',
          },
        },
      ],
      default: [],
    },

    /** Ẩn/hiện nút & trang Chi tiết khóa học ngoài trang khách hàng */
    isDetailHidden: {
      type: Boolean,
      default: false,
    },

    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'coursecampaigns',
  }
);

// Index để tăng tốc query và sort
courseCampaignSchema.index({ months: 1 });
courseCampaignSchema.index({ isHidden: 1 });

const CourseCampaign = mongoose.model('CourseCampaign', courseCampaignSchema);

module.exports = CourseCampaign;
