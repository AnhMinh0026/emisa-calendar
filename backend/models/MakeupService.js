'use strict';

const mongoose = require('mongoose');

/**
 * Schema: MakeupServices
 *
 * Lưu từng dịch vụ makeup, dịch vụ đi kèm hoặc phụ phí thuộc một MakeupCategory.
 * Hỗ trợ 3 kiểu giá:
 *  - 'fixed' : Giá cố định (VD: 600.000 VNĐ, 80.000 VNĐ/giờ)
 *  - 'range' : Khoảng giá từ - đến (VD: 850.000 – 1.500.000 VNĐ)
 *  - 'custom': Giá chữ tùy chỉnh hoặc không có giá cố định (VD: "Liên hệ", hoặc chỉ có mô tả phụ phí)
 */
const makeupServiceSchema = new mongoose.Schema(
  {
    /** Hạng mục cha */
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MakeupCategory',
      required: [true, 'Hạng mục dịch vụ là bắt buộc'],
      index: true,
    },

    /** Tên dịch vụ / hạng mục phụ phí */
    name: {
      type: String,
      required: [true, 'Tên dịch vụ là bắt buộc'],
      trim: true,
    },

    /** Kiểu hiển thị giá */
    priceType: {
      type: String,
      enum: {
        values: ['fixed', 'range', 'custom'],
        message: 'Kiểu giá phải là fixed, range hoặc custom',
      },
      default: 'fixed',
    },

    /** Giá cố định (VNĐ) khi priceType === 'fixed' */
    price: {
      type: Number,
      min: [0, 'Giá tiền không thể là số âm'],
      default: null,
    },

    /** Giá tối thiểu (VNĐ) khi priceType === 'range' */
    priceMin: {
      type: Number,
      min: [0, 'Giá tối thiểu không thể là số âm'],
      default: null,
    },

    /** Giá tối đa (VNĐ) khi priceType === 'range' */
    priceMax: {
      type: Number,
      min: [0, 'Giá tối đa không thể là số âm'],
      default: null,
    },

    /** Nội dung giá tùy chỉnh khi priceType === 'custom' (có thể để trống) */
    priceText: {
      type: String,
      trim: true,
      default: '',
    },

    /** Đơn vị tính đi kèm sau VNĐ (VD: '', '/giờ', '/lịch hẹn', '/lần') */
    unit: {
      type: String,
      trim: true,
      default: '',
    },

    /** Mô tả chi tiết (hỗ trợ xuống dòng nhiều ý) */
    description: {
      type: String,
      trim: true,
      default: '',
    },

    /** Thứ tự sắp xếp trong hạng mục */
    order: {
      type: Number,
      default: 0,
      index: true,
    },

    /** Ẩn/hiện dịch vụ trên trang khách hàng */
    isHidden: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'makeup_services',
  }
);

makeupServiceSchema.index({ categoryId: 1, order: 1, createdAt: 1 });

const MakeupService = mongoose.model('MakeupService', makeupServiceSchema);

module.exports = MakeupService;
