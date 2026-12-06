'use strict';

const express = require('express');
const {
  getSetting,
  upsertSetting,
  uploadPolicyPdf,
  deletePolicyPdf,
  streamPolicyPdf,
} = require('../controllers/settingController');
const { verifyToken } = require('../middleware/authMiddleware');
const { createPdfUploadMiddleware } = require('../middleware/uploadMiddleware');

const router = express.Router();
const handlePolicyPdfUpload = createPdfUploadMiddleware('file');

// ── File PDF Chính sách học viên (đặt TRƯỚC route /:key) ─────────────────────
// GET    /api/settings/policy-pdf/file (Public — stream PDF trực tiếp)
router.get('/policy-pdf/file', streamPolicyPdf);

// POST   /api/settings/policy-pdf      (Protected — Admin upload/thay file PDF)
router.post('/policy-pdf', verifyToken, handlePolicyPdfUpload, uploadPolicyPdf);

// DELETE /api/settings/policy-pdf      (Protected — Admin gỡ file PDF)
router.delete('/policy-pdf', verifyToken, deletePolicyPdf);

// GET /api/settings/:key (Public)
router.get('/:key', getSetting);

// PUT /api/settings/:key (Protected)
router.put('/:key', verifyToken, upsertSetting);

module.exports = router;
