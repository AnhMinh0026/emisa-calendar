'use strict';

const express = require('express');
const router = express.Router();

const {
  getAllFeedbacks,
  uploadFeedbackImage,
  createFeedback,
  updateFeedback,
  deleteFeedback,
} = require('../controllers/feedbackController');
const { verifyToken } = require('../middleware/authMiddleware');
const { createImageUploadMiddleware } = require('../middleware/uploadMiddleware');

const handleFeedbackImageUpload = createImageUploadMiddleware('image');

// GET    /api/feedbacks         → Lấy danh sách feedback (Public: ?isPublic=true)
router.get('/', getAllFeedbacks);

// POST   /api/feedbacks/upload  → Upload ảnh feedback lên Cloudinary (Protected)
router.post('/upload', verifyToken, handleFeedbackImageUpload, uploadFeedbackImage);

// POST   /api/feedbacks         → Tạo feedback mới (Protected)
router.post('/', verifyToken, createFeedback);

// PUT    /api/feedbacks/:id     → Cập nhật / Ẩn-Hiện feedback (Protected)
router.put('/:id', verifyToken, updateFeedback);

// DELETE /api/feedbacks/:id     → Xóa feedback (Protected)
router.delete('/:id', verifyToken, deleteFeedback);

module.exports = router;
