'use strict';

const cloudinary = require('cloudinary').v2;

/**
 * Cấu hình kết nối Cloudinary từ biến môi trường trong backend/.env
 */
const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'bvckagih',
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
};

/**
 * Upload buffer hình ảnh lên Cloudinary vào thư mục Calendar/Course
 * @param {Buffer} fileBuffer Buffer của file ảnh từ multer memoryStorage
 * @param {string} folder Thư mục đích trên Cloudinary (mặc định: 'Calendar/Course')
 * @returns {Promise<{ secure_url: string, public_id: string }>}
 */
const uploadBufferToCloudinary = (fileBuffer, folder = process.env.CLOUDINARY_FOLDER || 'Calendar/Course') => {
  configureCloudinary();

  if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return Promise.reject(
      new Error('Chưa cấu hình CLOUDINARY_API_KEY hoặc CLOUDINARY_API_SECRET trong file backend/.env')
    );
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 1200, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    uploadStream.end(fileBuffer);
  });
};

/**
 * Xóa hình ảnh trên Cloudinary theo public_id (không làm gián đoạn luồng chính nếu lỗi)
 * @param {string} publicId
 */
const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return;
  try {
    configureCloudinary();
    if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return;
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn(`[Cloudinary] Không thể xóa ảnh cũ (${publicId}):`, err.message);
  }
};

module.exports = {
  cloudinary,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
