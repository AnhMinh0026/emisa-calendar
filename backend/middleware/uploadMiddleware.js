'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const MAX_IMAGE_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_PDF_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

/**
 * Lưu file tạm ra đĩa (os.tmpdir()) thay vì RAM (memoryStorage)
 * để tránh tràn giới hạn 512MB RAM trên Render Free khi upload ảnh liên tiếp.
 */
const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, os.tmpdir());
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.tmp';
    const safeExt = /^[a-z0-9.]+$/i.test(ext) ? ext : '.tmp';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `emisa-upload-${uniqueSuffix}${safeExt}`);
  },
});

const imageFileFilter = (_req, file, cb) => {
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận định dạng file hình ảnh (JPG, PNG, WEBP, ...).'), false);
  }
};

const pdfFileFilter = (_req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname || '').toLowerCase() === '.pdf';
  if (isPdfMime || isPdfExt) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận định dạng file PDF (.pdf).'), false);
  }
};

const upload = multer({
  storage: diskStorage,
  limits: {
    fileSize: MAX_IMAGE_FILE_SIZE_BYTES,
    files: 1,
    fields: 10,
    parts: 15,
  },
  fileFilter: imageFileFilter,
});

const uploadPdf = multer({
  storage: diskStorage,
  limits: {
    fileSize: MAX_PDF_FILE_SIZE_BYTES,
    files: 1,
    fields: 10,
    parts: 15,
  },
  fileFilter: pdfFileFilter,
});

/**
 * Tạo middleware xử lý upload 1 file ảnh theo fieldName và chuẩn hóa lỗi multer.
 * @param {string} fieldName Tên field form-data (VD: 'image', 'thumbnail')
 */
const createImageUploadMiddleware = (fieldName) => (req, res, next) => {
  upload.single(fieldName)(req, res, (err) => {
    if (err) {
      if (req.file?.path) {
        cleanupTempFile(req.file.path);
      }
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Kích thước ảnh tối đa là 10MB. Vui lòng chọn ảnh nhẹ hơn.'
          : err.message || 'Lỗi khi tải file ảnh.';
      return res.status(400).json({ success: false, message: msg });
    }
    next();
  });
};

/**
 * Tạo middleware xử lý upload 1 file PDF (lưu tạm os.tmpdir(), tối đa 10MB).
 * @param {string} fieldName Tên field form-data (mặc định: 'file')
 */
const createPdfUploadMiddleware = (fieldName = 'file') => (req, res, next) => {
  uploadPdf.single(fieldName)(req, res, (err) => {
    if (err) {
      if (req.file?.path) {
        cleanupTempFile(req.file.path);
      }
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Kích thước file PDF tối đa là 10MB. Vui lòng nén file nhẹ hơn.'
          : err.message || 'Lỗi khi tải file PDF.';
      return res.status(400).json({ success: false, message: msg });
    }
    next();
  });
};

/**
 * Xóa file tạm trên đĩa sau khi upload (hoặc khi có lỗi). Không throw nếu file đã biến mất.
 * @param {string | undefined} filePath
 */
const cleanupTempFile = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(`[Upload] Không thể xóa file tạm (${filePath}):`, err.message);
    }
  }
};

module.exports = {
  createImageUploadMiddleware,
  createPdfUploadMiddleware,
  cleanupTempFile,
};
