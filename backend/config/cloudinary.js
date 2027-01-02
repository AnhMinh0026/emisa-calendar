'use strict';

const cloudinary = require('cloudinary').v2;

const CLOUDINARY_UPLOAD_TIMEOUT_MS = 30000;
const DEFAULT_TRANSFORMATION = [
  { width: 1200, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
];
const DETAIL_IMAGE_TRANSFORMATION = [
  { width: 2200, crop: 'limit', quality: 'auto:best', fetch_format: 'auto' },
];

let isConfigured = false;

/**
 * Cấu hình kết nối Cloudinary một lần duy nhất từ biến môi trường.
 */
const ensureCloudinaryConfigured = () => {
  if (isConfigured) return;

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'bvckagih',
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  isConfigured = true;
};

const assertCloudinaryCredentials = () => {
  if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new Error(
      'Chưa cấu hình CLOUDINARY_API_KEY hoặc CLOUDINARY_API_SECRET trong biến môi trường.'
    );
  }
};

/**
 * Upload file ảnh từ đường dẫn tạm trên đĩa lên Cloudinary (tránh giữ file trong RAM).
 * @param {string} filePath Đường dẫn file tạm từ multer diskStorage
 * @param {string} folder Thư mục đích trên Cloudinary (mặc định: 'Calendar/Course')
 * @returns {Promise<{ secure_url: string, public_id: string }>}
 */
const uploadFileToCloudinary = async (
  filePath,
  folder = process.env.CLOUDINARY_FOLDER || 'Calendar/Course'
) => {
  ensureCloudinaryConfigured();
  assertCloudinaryCredentials();

  return cloudinary.uploader.upload(filePath, {
    folder,
    resource_type: 'image',
    timeout: CLOUDINARY_UPLOAD_TIMEOUT_MS,
    transformation: DEFAULT_TRANSFORMATION,
  });
};

/**
 * Upload ảnh thông tin chi tiết khóa học (poster/infographic PNG, JPG) lên Cloudinary
 * với độ phân giải cao (width tối đa 2200px, quality auto:best) để giữ nét chữ nhỏ.
 * @param {string} filePath Đường dẫn file tạm từ multer diskStorage
 * @param {string} folder Thư mục đích trên Cloudinary (mặc định: 'Calendar/CourseDetail')
 * @returns {Promise<{ secure_url: string, public_id: string }>}
 */
const uploadDetailImageToCloudinary = async (
  filePath,
  folder = process.env.CLOUDINARY_COURSE_DETAIL_FOLDER || 'Calendar/CourseDetail'
) => {
  ensureCloudinaryConfigured();
  assertCloudinaryCredentials();

  return cloudinary.uploader.upload(filePath, {
    folder,
    resource_type: 'image',
    timeout: 60000,
    transformation: DETAIL_IMAGE_TRANSFORMATION,
  });
};

/**
 * Upload buffer hình ảnh lên Cloudinary (giữ tương thích ngược, có bắt stream error & timeout).
 * @param {Buffer} fileBuffer Buffer của file ảnh
 * @param {string} folder Thư mục đích trên Cloudinary (mặc định: 'Calendar/Course')
 * @returns {Promise<{ secure_url: string, public_id: string }>}
 */
const uploadBufferToCloudinary = (
  fileBuffer,
  folder = process.env.CLOUDINARY_FOLDER || 'Calendar/Course'
) => {
  ensureCloudinaryConfigured();

  try {
    assertCloudinaryCredentials();
  } catch (err) {
    return Promise.reject(err);
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err, result) => {
      if (settled) return;
      settled = true;
      if (err) return reject(err);
      resolve(result);
    };

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        timeout: CLOUDINARY_UPLOAD_TIMEOUT_MS,
        transformation: DEFAULT_TRANSFORMATION,
      },
      (error, result) => finish(error, result)
    );

    uploadStream.on('error', (streamErr) => finish(streamErr));
    uploadStream.end(fileBuffer);
  });
};

/**
 * Upload file PDF từ đường dẫn tạm trên đĩa lên Cloudinary dạng raw (tránh giữ file trong RAM).
 * @param {string} filePath Đường dẫn file PDF tạm từ multer diskStorage
 * @param {string} folder Thư mục đích trên Cloudinary (mặc định: 'Calendar/Policy')
 * @returns {Promise<{ secure_url: string, public_id: string, bytes: number }>}
 */
const uploadPdfToCloudinary = async (
  filePath,
  folder = process.env.CLOUDINARY_POLICY_FOLDER || 'Calendar/Policy'
) => {
  ensureCloudinaryConfigured();
  assertCloudinaryCredentials();

  return cloudinary.uploader.upload(filePath, {
    folder,
    resource_type: 'raw',
    public_id: `policy-${Date.now()}.pdf`,
    overwrite: false,
    timeout: 60000,
  });
};

/**
 * Tạo URL tải có chữ ký (signed API download URL) cho file raw trên Cloudinary.
 * Dùng làm fallback tự động nếu tài khoản Cloudinary Free chặn tải PDF trực tiếp.
 * @param {string} publicId
 * @returns {string | null}
 */
const getSignedRawDownloadUrl = (publicId) => {
  if (!publicId) return null;
  ensureCloudinaryConfigured();
  if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return null;
  }
  return cloudinary.utils.private_download_url(publicId, '', {
    resource_type: 'raw',
    type: 'upload',
    expires_at: Math.floor(Date.now() / 1000) + 120,
  });
};

/**
 * Xóa tài nguyên trên Cloudinary theo public_id (không làm gián đoạn luồng chính nếu lỗi)
 * @param {string} publicId
 * @param {'image' | 'raw' | 'video'} resourceType
 */
const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId) return;
  try {
    ensureCloudinaryConfigured();
    if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return;
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      timeout: 15000,
    });
  } catch (err) {
    console.warn(`[Cloudinary] Không thể xóa tệp cũ (${publicId}):`, err.message);
  }
};

module.exports = {
  cloudinary,
  uploadFileToCloudinary,
  uploadDetailImageToCloudinary,
  uploadPdfToCloudinary,
  uploadBufferToCloudinary,
  getSignedRawDownloadUrl,
  deleteFromCloudinary,
};
