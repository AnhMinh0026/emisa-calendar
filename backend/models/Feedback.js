'use strict';

const mongoose = require('mongoose');

/**
 * Schema: Feedbacks
 *
 * Lưu trữ hình ảnh feedback của học viên đã học (ảnh chụp tin nhắn, ảnh thành phẩm makeup...).
 * Hình ảnh được lưu trên Cloudinary trong thư mục Calendar/Feedback.
 */
const feedbackSchema = new mongoose.Schema(
  {
    imageUrl: {
      type: String,
      required: [true, 'Hình ảnh feedback là bắt buộc'],
      trim: true,
    },

    imagePublicId: {
      type: String,
      trim: true,
      default: '',
    },

    /** Tên học viên (tùy chọn) */
    studentName: {
      type: String,
      trim: true,
      default: '',
    },

    /** Phân loại / Mã tab hiển thị (VD: 'BASIC', '1:1', 'ADV') */
    category: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },

    /** Khóa học liên quan (tùy chọn — dùng để lọc feedback theo khóa học) */
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourseCampaign',
      default: null,
      index: true,
    },

    /** Ghi chú / nhận xét nổi bật hiển thị dưới ảnh (tùy chọn) */
    caption: {
      type: String,
      trim: true,
      default: '',
    },

    /** Trạng thái ẩn/hiện trên trang Public */
    isHidden: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'feedbacks',
  }
);

feedbackSchema.index({ isHidden: 1, createdAt: -1 });

const Feedback = mongoose.model('Feedback', feedbackSchema);

module.exports = Feedback;
