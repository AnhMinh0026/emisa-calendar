'use strict';

const mongoose = require('mongoose');
const CourseCampaign = require('../models/CourseCampaign');
const ClassSession = require('../models/ClassSession');
const {
  uploadFileToCloudinary,
  uploadDetailImageToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');
const { cleanupTempFile } = require('../middleware/uploadMiddleware');

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: handleServerError — Chuẩn hoá lỗi trả về
// ─────────────────────────────────────────────────────────────────────────────
const handleServerError = (res, fn, error) => {
  console.error(`[${fn}] Error:`, error);

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu không hợp lệ.',
      errors: Object.values(error.errors).map((e) => e.message),
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Lỗi server nội bộ.',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: validateMonths
// Kiểm tra mảng months hợp lệ: không rỗng, đúng định dạng MM/YYYY,
// không trùng lặp, sắp xếp theo thứ tự tăng dần.
// ─────────────────────────────────────────────────────────────────────────────
const parseAndValidateMonths = (rawMonths) => {
  if (!Array.isArray(rawMonths) || rawMonths.length === 0) {
    return { error: 'months phải là mảng không rỗng.' };
  }

  const pattern = /^\d{2}\/\d{4}$/;
  const invalid = rawMonths.filter((m) => typeof m !== 'string' || !pattern.test(m));
  if (invalid.length > 0) {
    return { error: `months chứa giá trị không hợp lệ: ${invalid.join(', ')}. Định dạng yêu cầu: MM/YYYY` };
  }

  // Loại bỏ trùng và sắp xếp tăng dần (YYYY-MM để sort đúng)
  const sorted = [...new Set(rawMonths)].sort((a, b) => {
    const [ma, ya] = a.split('/');
    const [mb, yb] = b.split('/');
    return Number(ya) !== Number(yb) ? Number(ya) - Number(yb) : Number(ma) - Number(mb);
  });

  return { months: sorted };
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: parseOptionalNumber — Chuẩn hóa trường số tùy chọn (cho phép null/rỗng)
// ─────────────────────────────────────────────────────────────────────────────
const parseOptionalNumber = (val, { min = 0, fieldName = 'Giá trị' } = {}) => {
  if (val === undefined) return { provided: false };
  if (val === null || val === '') return { provided: true, value: null };
  const num = Number(val);
  if (Number.isNaN(num) || num < min) {
    return {
      provided: true,
      error: `${fieldName} phải là số hợp lệ (>= ${min}).`,
    };
  }
  return { provided: true, value: num };
};

/**
 * Chuẩn hóa danh sách ảnh chi tiết khóa học [{ url, publicId }].
 */
const parseDetailImages = (raw) => {
  if (raw === undefined) return { provided: false };
  if (raw === null) return { provided: true, value: [] };
  if (!Array.isArray(raw)) {
    return { provided: true, error: 'detailImages phải là một mảng danh sách ảnh.' };
  }
  const normalized = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const url = typeof item.url === 'string' ? item.url.trim() : '';
    if (!url) continue;
    normalized.push({
      url,
      publicId: typeof item.publicId === 'string' ? item.publicId.trim() : '',
    });
  }
  return { provided: true, value: normalized };
};

// ─────────────────────────────────────────────────────────────────────────────
// createCampaign — POST /api/campaigns
// ─────────────────────────────────────────────────────────────────────────────
const createCampaign = async (req, res) => {
  try {
    const {
      title,
      description,
      price,
      totalSessions,
      classSize,
      months,
      isHidden,
      isHot,
      thumbnailUrl,
      thumbnailPublicId,
      detailImages,
      isDetailHidden,
    } = req.body;

    if (!title || !months) {
      return res.status(400).json({
        success: false,
        message: "Thiếu thông tin bắt buộc: title và months (mảng 'MM/YYYY').",
      });
    }

    const validated = parseAndValidateMonths(months);
    if (validated.error) {
      return res.status(400).json({ success: false, message: validated.error });
    }

    const parsedPrice = parseOptionalNumber(price, { min: 0, fieldName: 'Giá khóa học' });
    if (parsedPrice.error) {
      return res.status(400).json({ success: false, message: parsedPrice.error });
    }

    const parsedSessions = parseOptionalNumber(totalSessions, { min: 1, fieldName: 'Số buổi học' });
    if (parsedSessions.error) {
      return res.status(400).json({ success: false, message: parsedSessions.error });
    }

    const parsedDetailImages = parseDetailImages(detailImages);
    if (parsedDetailImages.error) {
      return res.status(400).json({ success: false, message: parsedDetailImages.error });
    }

    const campaign = await CourseCampaign.create({
      title,
      description,
      price: parsedPrice.provided ? parsedPrice.value : null,
      totalSessions: parsedSessions.provided ? parsedSessions.value : null,
      classSize: typeof classSize === 'string' ? classSize.trim() : '',
      months: validated.months,
      isHidden: isHidden !== undefined ? Boolean(isHidden) : false,
      isHot: isHot !== undefined ? Boolean(isHot) : false,
      thumbnailUrl: typeof thumbnailUrl === 'string' ? thumbnailUrl.trim() : '',
      thumbnailPublicId: typeof thumbnailPublicId === 'string' ? thumbnailPublicId.trim() : '',
      detailImages: parsedDetailImages.provided ? parsedDetailImages.value : [],
      isDetailHidden: isDetailHidden !== undefined ? Boolean(isDetailHidden) : false,
    });

    return res.status(201).json({
      success: true,
      message: 'Tạo khóa học thành công.',
      data: campaign,
    });
  } catch (error) {
    return handleServerError(res, 'createCampaign', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// getAllCampaigns — GET /api/campaigns
// ─────────────────────────────────────────────────────────────────────────────
const getAllCampaigns = async (req, res) => {
  try {
    const { isPublic, limit: rawLimit } = req.query;
    const filter = { isArchived: false };
    if (isPublic === 'true') {
      filter.isHidden = { $ne: true };
    }

    const parsedLimit = parseInt(rawLimit, 10);
    const limit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 500)
      : 200;

    const campaigns = await CourseCampaign.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    // Khi phía Public gọi: nếu Admin đang ẩn chi tiết khóa học thì không trả về mảng ảnh chi tiết
    const responseData =
      isPublic === 'true'
        ? campaigns.map((c) =>
            c.isDetailHidden ? { ...c, detailImages: [] } : c
          )
        : campaigns;

    return res.status(200).json({
      success: true,
      count: responseData.length,
      data: responseData,
    });
  } catch (error) {
    return handleServerError(res, 'getAllCampaigns', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// updateCampaign — PUT /api/campaigns/:id
// ─────────────────────────────────────────────────────────────────────────────
const updateCampaign = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
    }

    const {
      title,
      description,
      price,
      totalSessions,
      classSize,
      months,
      isHidden,
      isHot,
      thumbnailUrl,
      thumbnailPublicId,
      detailImages,
      isDetailHidden,
    } = req.body;
    const updateFields = {};

    if (title             !== undefined) updateFields.title             = title;
    if (description       !== undefined) updateFields.description       = description;
    if (classSize         !== undefined) updateFields.classSize         = typeof classSize === 'string' ? classSize.trim() : '';
    if (isHidden          !== undefined) updateFields.isHidden          = Boolean(isHidden);
    if (isHot             !== undefined) updateFields.isHot             = Boolean(isHot);
    if (isDetailHidden    !== undefined) updateFields.isDetailHidden    = Boolean(isDetailHidden);
    if (thumbnailUrl      !== undefined) updateFields.thumbnailUrl      = typeof thumbnailUrl === 'string' ? thumbnailUrl.trim() : '';
    if (thumbnailPublicId !== undefined) updateFields.thumbnailPublicId = typeof thumbnailPublicId === 'string' ? thumbnailPublicId.trim() : '';

    const parsedDetailImages = parseDetailImages(detailImages);
    if (parsedDetailImages.error) {
      return res.status(400).json({ success: false, message: parsedDetailImages.error });
    }
    if (parsedDetailImages.provided) {
      updateFields.detailImages = parsedDetailImages.value;
    }

    const parsedPrice = parseOptionalNumber(price, { min: 0, fieldName: 'Giá khóa học' });
    if (parsedPrice.error) {
      return res.status(400).json({ success: false, message: parsedPrice.error });
    }
    if (parsedPrice.provided) {
      updateFields.price = parsedPrice.value;
    }

    const parsedSessions = parseOptionalNumber(totalSessions, { min: 1, fieldName: 'Số buổi học' });
    if (parsedSessions.error) {
      return res.status(400).json({ success: false, message: parsedSessions.error });
    }
    if (parsedSessions.provided) {
      updateFields.totalSessions = parsedSessions.value;
    }

    const current = await CourseCampaign.findById(id).lean();
    if (!current) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khóa học.' });
    }

    if (months !== undefined) {
      const validated = parseAndValidateMonths(months);
      if (validated.error) {
        return res.status(400).json({ success: false, message: validated.error });
      }

      // Kiểm tra: Nếu bỏ tháng nào đó, đảm bảo không có lớp học nào đang dùng tháng đó
      const removedMonths = (current.months || []).filter(
        (m) => !validated.months.includes(m)
      );
      if (removedMonths.length > 0) {
        const linkedCount = await ClassSession.countDocuments({
          campaignId: id,
          campaignMonth: { $in: removedMonths },
        });
        if (linkedCount > 0) {
          return res.status(400).json({
            success: false,
            message: `Không thể bỏ tháng ${removedMonths.join(', ')} vì còn ${linkedCount} lớp học đang sử dụng.`,
          });
        }
      }

      updateFields.months = validated.months;
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Không có trường nào được cập nhật. Cung cấp ít nhất: title, description, months, thumbnailUrl hoặc isHidden.',
      });
    }

    // Nếu thay đổi hoặc xóa ảnh thumbnail, dọn dẹp ảnh cũ trên Cloudinary
    if (
      current.thumbnailPublicId &&
      ((thumbnailPublicId !== undefined && thumbnailPublicId !== current.thumbnailPublicId) ||
        (thumbnailUrl !== undefined && !thumbnailUrl && thumbnailPublicId === undefined))
    ) {
      deleteFromCloudinary(current.thumbnailPublicId).catch((err) => {
        console.warn('[updateCampaign] deleteFromCloudinary error:', err.message);
      });
      if (!updateFields.thumbnailUrl && thumbnailPublicId === undefined) {
        updateFields.thumbnailPublicId = '';
      }
    }

    // Nếu thay đổi hoặc xóa ảnh chi tiết khóa học, dọn các ảnh đã bị gỡ khỏi Cloudinary
    if (parsedDetailImages.provided && Array.isArray(current.detailImages)) {
      const nextPublicIds = new Set(
        parsedDetailImages.value.map((img) => img.publicId).filter(Boolean)
      );
      current.detailImages.forEach((oldImg) => {
        if (oldImg?.publicId && !nextPublicIds.has(oldImg.publicId)) {
          deleteFromCloudinary(oldImg.publicId).catch((err) => {
            console.warn('[updateCampaign] deleteFromCloudinary detail image error:', err.message);
          });
        }
      });
    }

    const updated = await CourseCampaign.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khóa học.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Cập nhật khóa học thành công.',
      data: updated,
    });
  } catch (error) {
    return handleServerError(res, 'updateCampaign', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// deleteCampaign — DELETE /api/campaigns/:id
//
// RÀNG BUỘC TOÀN VẸN DỮ LIỆU:
//   Trước khi xóa, kiểm tra xem có ClassSession nào đang tham chiếu
//   campaignId này không. Nếu có → từ chối 400, bảo toàn dữ liệu.
// ─────────────────────────────────────────────────────────────────────────────
const deleteCampaign = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
    }

    const linkedSessionCount = await ClassSession.countDocuments({ campaignId: id });

    if (linkedSessionCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể xóa! Khóa học này còn ${linkedSessionCount} lớp học liên kết. Hãy xóa các lớp học trước.`,
        linkedSessionCount,
      });
    }

    const deleted = await CourseCampaign.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khóa học.' });
    }

    if (deleted.thumbnailPublicId) {
      deleteFromCloudinary(deleted.thumbnailPublicId).catch((err) => {
        console.warn('[deleteCampaign] deleteFromCloudinary error:', err.message);
      });
    }

    if (Array.isArray(deleted.detailImages) && deleted.detailImages.length > 0) {
      deleted.detailImages.forEach((img) => {
        if (img?.publicId) {
          deleteFromCloudinary(img.publicId).catch((err) => {
            console.warn('[deleteCampaign] deleteFromCloudinary detail image error:', err.message);
          });
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: `Đã xóa khóa học "${deleted.title}" thành công.`,
    });
  } catch (error) {
    return handleServerError(res, 'deleteCampaign', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// uploadCampaignThumbnail — POST /api/campaigns/upload-thumbnail
// Upload hình ảnh thumbnail lên Cloudinary (folder: Calendar/Course)
// ─────────────────────────────────────────────────────────────────────────────
const uploadCampaignThumbnail = async (req, res) => {
  const tempFilePath = req.file?.path;
  try {
    if (!tempFilePath) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn một file hình ảnh để tải lên.',
      });
    }

    const result = await uploadFileToCloudinary(tempFilePath);

    return res.status(200).json({
      success: true,
      message: 'Tải ảnh thumbnail lên thành công.',
      data: {
        thumbnailUrl: result.secure_url,
        thumbnailPublicId: result.public_id,
      },
    });
  } catch (error) {
    console.error('[uploadCampaignThumbnail] Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Không thể tải ảnh lên Cloudinary. Vui lòng kiểm tra cấu hình.',
    });
  } finally {
    await cleanupTempFile(tempFilePath);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// uploadCampaignDetailImage — POST /api/campaigns/upload-detail-image
// Upload ảnh thông tin chi tiết khóa học (PNG, JPG) chất lượng cao lên Cloudinary
// ─────────────────────────────────────────────────────────────────────────────
const uploadCampaignDetailImage = async (req, res) => {
  const tempFilePath = req.file?.path;
  try {
    if (!tempFilePath) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn một file ảnh PNG hoặc JPG để tải lên.',
      });
    }

    const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (req.file?.mimetype && !allowedMimes.includes(req.file.mimetype.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Chỉ chấp nhận ảnh định dạng PNG, JPG hoặc WEBP.',
      });
    }

    const result = await uploadDetailImageToCloudinary(tempFilePath);

    return res.status(200).json({
      success: true,
      message: 'Tải ảnh chi tiết khóa học lên thành công.',
      data: {
        url: result.secure_url,
        publicId: result.public_id,
      },
    });
  } catch (error) {
    console.error('[uploadCampaignDetailImage] Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Không thể tải ảnh lên Cloudinary. Vui lòng kiểm tra cấu hình.',
    });
  } finally {
    await cleanupTempFile(tempFilePath);
  }
};

module.exports = {
  createCampaign,
  getAllCampaigns,
  updateCampaign,
  deleteCampaign,
  uploadCampaignThumbnail,
  uploadCampaignDetailImage,
};
