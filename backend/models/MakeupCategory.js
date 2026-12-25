'use strict';

const mongoose = require('mongoose');

/**
 * Schema: MakeupCategories
 *
 * Lưu các hạng mục chính trong Bảng giá dịch vụ Makeup
 * (VD: "MAKEUP SERVICES", "DỊCH VỤ ĐI KÈM", "PHỤ PHÍ").
 */
const makeupCategorySchema = new mongoose.Schema(
  {
    /** Tên hạng mục hiển thị (VD: "MAKEUP SERVICES", "DỊCH VỤ ĐI KÈM", "PHỤ PHÍ") */
    name: {
      type: String,
      required: [true, 'Tên hạng mục là bắt buộc'],
      trim: true,
    },

    /**
     * Kiểu trình bày các dịch vụ bên trong hạng mục:
     * - 'numbered' : Đánh số thứ tự 1., 2., 3. kèm mô tả nhiều dòng (như mục I. MAKEUP SERVICES)
     * - 'list'     : Danh sách gọn 2 cột tên dịch vụ - giá tiền (như mục II. DỊCH VỤ ĐI KÈM)
     * - 'surcharge': Danh sách gạch đầu dòng phụ phí / điều khoản (như mục III. PHỤ PHÍ)
     */
    displayStyle: {
      type: String,
      enum: {
        values: ['numbered', 'list', 'surcharge'],
        message: 'Kiểu hiển thị phải là numbered, list hoặc surcharge',
      },
      default: 'list',
    },

    /** Ghi chú nhỏ hiển thị cuối hạng mục (tùy chọn) */
    note: {
      type: String,
      trim: true,
      default: '',
    },

    /** Thứ tự sắp xếp hiển thị (tăng dần) */
    order: {
      type: Number,
      default: 0,
      index: true,
    },

    /** Ẩn/hiện toàn bộ hạng mục trên trang khách hàng */
    isHidden: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'makeup_categories',
  }
);

makeupCategorySchema.index({ order: 1, createdAt: 1 });

const MakeupCategory = mongoose.model('MakeupCategory', makeupCategorySchema);

module.exports = MakeupCategory;
