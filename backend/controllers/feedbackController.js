'use strict';

const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');
const { uploadFileToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { cleanupTempFile } = require('../middleware/uploadMiddleware');

const FEEDBACK_FOLDER = process.env.CLOUDINARY_FEEDBACK_FOLDER || 'Calendar/Feedback';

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
// getAllFeedbacks — GET /api/feedbacks
// Query: ?isPublic=true (chỉ trả về các feedback đang hiện), ?campaignId=...
// ─────────────────────────────────────────────────────────────────────────────
const getAllFeedbacks = async (req, res) => {
  try {
    const { isPublic, campaignId, category, limit: rawLimit } = req.query;
    const filter = {};

    if (isPublic === 'true') {
      filter.isHidden = { $ne: true };
    }

    if (campaignId && mongoose.Types.ObjectId.isValid(campaignId)) {
      filter.campaignId = campaignId;
    }

    if (typeof category === 'string' && category.trim()) {
      filter.category = category.trim();
    }

    const parsedLimit = parseInt(rawLimit, 10);
    const limit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 1000)
      : 500;

    const feedbacks = await Feedback.find(filter)
      .populate('campaignId', 'title')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      count: feedbacks.length,
      data: feedbacks,
    });
  } catch (error) {
    return handleServerError(res, 'getAllFeedbacks', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// uploadFeedbackImage — POST /api/feedbacks/upload
// Upload ảnh feedback lên Cloudinary vào thư mục Calendar/Feedback
// ─────────────────────────────────────────────────────────────────────────────
const uploadFeedbackImage = async (req, res) => {
  const tempFilePath = req.file?.path;
  try {
    if (!tempFilePath) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn một file hình ảnh để tải lên.',
      });
    }

    const result = await uploadFileToCloudinary(tempFilePath, FEEDBACK_FOLDER);

    return res.status(200).json({
      success: true,
      message: 'Tải ảnh feedback lên thành công.',
      data: {
        imageUrl: result.secure_url,
        imagePublicId: result.public_id,
      },
    });
  } catch (error) {
    console.error('[uploadFeedbackImage] Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Không thể tải ảnh lên Cloudinary. Vui lòng kiểm tra cấu hình.',
    });
  } finally {
    await cleanupTempFile(tempFilePath);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// createFeedback — POST /api/feedbacks
// ─────────────────────────────────────────────────────────────────────────────
const createFeedback = async (req, res) => {
  try {
    const { imageUrl, imagePublicId, studentName, category, campaignId, caption, isHidden } = req.body;

    if (!imageUrl || typeof imageUrl !== 'string' || !imageUrl.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng tải lên hình ảnh feedback.',
      });
    }

    let validCampaignId = null;
    if (campaignId) {
      if (!mongoose.Types.ObjectId.isValid(campaignId)) {
        return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
      }
      validCampaignId = campaignId;
    }

    const created = await Feedback.create({
      imageUrl: imageUrl.trim(),
      imagePublicId: typeof imagePublicId === 'string' ? imagePublicId.trim() : '',
      studentName: typeof studentName === 'string' ? studentName.trim() : '',
      category: typeof category === 'string' ? category.trim() : '',
      campaignId: validCampaignId,
      caption: typeof caption === 'string' ? caption.trim() : '',
      isHidden: isHidden !== undefined ? Boolean(isHidden) : false,
    });

    const populated = await Feedback.findById(created._id)
      .populate('campaignId', 'title')
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Thêm ảnh feedback thành công.',
      data: populated || created,
    });
  } catch (error) {
    return handleServerError(res, 'createFeedback', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// updateFeedback — PUT /api/feedbacks/:id
// ─────────────────────────────────────────────────────────────────────────────
const updateFeedback = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID feedback không hợp lệ.' });
    }

    const current = await Feedback.findById(id).lean();
    if (!current) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy feedback.' });
    }

    const { imageUrl, imagePublicId, studentName, category, campaignId, caption, isHidden } = req.body;
    const updateFields = {};

    if (imageUrl !== undefined) {
      if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
        return res.status(400).json({ success: false, message: 'Hình ảnh feedback không được để trống.' });
      }
      updateFields.imageUrl = imageUrl.trim();
    }

    if (imagePublicId !== undefined) {
      updateFields.imagePublicId = typeof imagePublicId === 'string' ? imagePublicId.trim() : '';
    }

    if (studentName !== undefined) {
      updateFields.studentName = typeof studentName === 'string' ? studentName.trim() : '';
    }

    if (category !== undefined) {
      updateFields.category = typeof category === 'string' ? category.trim() : '';
    }

    if (caption !== undefined) {
      updateFields.caption = typeof caption === 'string' ? caption.trim() : '';
    }

    if (isHidden !== undefined) {
      updateFields.isHidden = Boolean(isHidden);
    }

    if (campaignId !== undefined) {
      if (!campaignId) {
        updateFields.campaignId = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(campaignId)) {
          return res.status(400).json({ success: false, message: 'ID khóa học không hợp lệ.' });
        }
        updateFields.campaignId = campaignId;
      }
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ success: false, message: 'Không có trường nào được cập nhật.' });
    }

    // Dọn ảnh cũ trên Cloudinary nếu Admin thay sang ảnh mới
    if (
      current.imagePublicId &&
      imagePublicId !== undefined &&
      imagePublicId !== current.imagePublicId
    ) {
      deleteFromCloudinary(current.imagePublicId).catch((err) => {
        console.warn('[updateFeedback] deleteFromCloudinary error:', err.message);
      });
    }

    const updated = await Feedback.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true }
    )
      .populate('campaignId', 'title')
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Cập nhật feedback thành công.',
      data: updated,
    });
  } catch (error) {
    return handleServerError(res, 'updateFeedback', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// deleteFeedback — DELETE /api/feedbacks/:id
// ─────────────────────────────────────────────────────────────────────────────
const deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID feedback không hợp lệ.' });
    }

    const deleted = await Feedback.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy feedback.' });
    }

    if (deleted.imagePublicId) {
      deleteFromCloudinary(deleted.imagePublicId).catch((err) => {
        console.warn('[deleteFeedback] deleteFromCloudinary error:', err.message);
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Đã xóa ảnh feedback thành công.',
    });
  } catch (error) {
    return handleServerError(res, 'deleteFeedback', error);
  }
};

module.exports = {
  getAllFeedbacks,
  uploadFeedbackImage,
  createFeedback,
  updateFeedback,
  deleteFeedback,
};
