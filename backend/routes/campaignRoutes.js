'use strict';

const express = require('express');
const router = express.Router();

const {
  createCampaign,
  getAllCampaigns,
  updateCampaign,
  deleteCampaign,
  uploadCampaignThumbnail,
  uploadCampaignDetailImage,
} = require('../controllers/campaignController');
const { verifyToken } = require('../middleware/authMiddleware');
const { createImageUploadMiddleware } = require('../middleware/uploadMiddleware');

const handleThumbnailUpload = createImageUploadMiddleware('thumbnail');
const handleDetailImageUpload = createImageUploadMiddleware('image');

// GET    /api/campaigns                  → Lấy danh sách tất cả khóa học (Public)
router.get('/', getAllCampaigns);

// POST   /api/campaigns/upload-thumbnail    → Upload ảnh thumbnail lên Cloudinary (Protected)
router.post('/upload-thumbnail', verifyToken, handleThumbnailUpload, uploadCampaignThumbnail);

// POST   /api/campaigns/upload-detail-image → Upload ảnh thông tin chi tiết khóa học (Protected)
router.post('/upload-detail-image', verifyToken, handleDetailImageUpload, uploadCampaignDetailImage);

// POST   /api/campaigns                  → Tạo khóa học mới (Protected)
router.post('/', verifyToken, createCampaign);

// PUT    /api/campaigns/:id              → Cập nhật khóa học (Protected)
router.put('/:id', verifyToken, updateCampaign);

// DELETE /api/campaigns/:id              → Xóa khóa học (Protected)
router.delete('/:id', verifyToken, deleteCampaign);

module.exports = router;
