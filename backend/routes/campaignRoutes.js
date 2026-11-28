'use strict';

const express = require('express');
const multer = require('multer');
const router = express.Router();

const {
  createCampaign,
  getAllCampaigns,
  updateCampaign,
  deleteCampaign,
  uploadCampaignThumbnail,
} = require('../controllers/campaignController');
const { verifyToken } = require('../middleware/authMiddleware');

// Cấu hình multer lưu file tạm trên RAM (giới hạn 8MB, chỉ nhận file ảnh)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận định dạng file hình ảnh (JPG, PNG, WEBP, ...).'), false);
    }
  },
});

const handleMulterUpload = (req, res, next) => {
  upload.single('thumbnail')(req, res, (err) => {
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

// GET    /api/campaigns                  → Lấy danh sách tất cả khóa học (Public)
router.get('/', getAllCampaigns);

// POST   /api/campaigns/upload-thumbnail → Upload ảnh thumbnail lên Cloudinary (Protected)
router.post('/upload-thumbnail', verifyToken, handleMulterUpload, uploadCampaignThumbnail);

// POST   /api/campaigns                  → Tạo khóa học mới (Protected)
router.post('/', verifyToken, createCampaign);

// PUT    /api/campaigns/:id              → Cập nhật khóa học (Protected)
router.put('/:id', verifyToken, updateCampaign);

// DELETE /api/campaigns/:id              → Xóa khóa học (Protected)
router.delete('/:id', verifyToken, deleteCampaign);

module.exports = router;
