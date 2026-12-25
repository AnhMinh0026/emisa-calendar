'use strict';

const express = require('express');
const router = express.Router();

const {
  getMakeupPricing,
  createCategory,
  updateCategory,
  deleteCategory,
  createServiceItem,
  updateServiceItem,
  deleteServiceItem,
  seedSamplePricing,
} = require('../controllers/makeupServiceController');
const { verifyToken } = require('../middleware/authMiddleware');

// GET    /api/makeup-services                  → Lấy toàn bộ bảng giá (Public: ?isPublic=true)
router.get('/', getMakeupPricing);

// POST   /api/makeup-services/seed-sample      → Khởi tạo bảng giá mẫu EMISA (Protected)
router.post('/seed-sample', verifyToken, seedSamplePricing);

// CRUD Hạng mục (Protected)
router.post('/categories', verifyToken, createCategory);
router.put('/categories/:id', verifyToken, updateCategory);
router.delete('/categories/:id', verifyToken, deleteCategory);

// CRUD Dịch vụ / Giá tiền (Protected)
router.post('/items', verifyToken, createServiceItem);
router.put('/items/:id', verifyToken, updateServiceItem);
router.delete('/items/:id', verifyToken, deleteServiceItem);

module.exports = router;
