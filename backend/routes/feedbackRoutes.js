'use strict';

const express = require('express');
const multer = require('multer');
const router = express.Router();

const {
  getAllFeedbacks,
  uploadFeedbackImage,
  createFeedback,
  updateFeedback,
  deleteFeedback,
} = require('../controllers/feedbackController');
const { verifyToken } = require('../middleware/authMiddleware');

// Lưu file tạm trên RAM (giới hạn 8MB, chỉ chấp nhận file ảnh)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận định dạng file hình ảnh (JPG, PNG, WEBP...).'), false);
    }
  },
});

const handleMulterUpload = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Kích thước ảnh tối đa là 8MB. Vui lòng chọn ảnh nhẹ hơn.'
          : err.message || 'Lỗi khi tải file ảnh.';
      return res.status(400).json({ success: false, message: msg });
    }
    next();
  });
};

// GET    /api/feedbacks         → Lấy danh sách feedback (Public: ?isPublic=true)
router.get('/', getAllFeedbacks);

// POST   /api/feedbacks/upload  → Upload ảnh feedback lên Cloudinary (Protected)
router.post('/upload', verifyToken, handleMulterUpload, uploadFeedbackImage);

// POST   /api/feedbacks         → Tạo feedback mới (Protected)
router.post('/', verifyToken, createFeedback);

// PUT    /api/feedbacks/:id     → Cập nhật / Ẩn-Hiện feedback (Protected)
router.put('/:id', verifyToken, updateFeedback);

// DELETE /api/feedbacks/:id     → Xóa feedback (Protected)
router.delete('/:id', verifyToken, deleteFeedback);

module.exports = router;
