'use strict';

const jwt = require('jsonwebtoken');

/**
 * Middleware kiểm tra tính hợp lệ của JWT token từ header Authorization.
 * Format: Authorization: Bearer <token>
 */
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Không tìm thấy token xác thực. Vui lòng đăng nhập.',
    });
  }

  const token = authHeader.split(' ')[1];
  const jwtSecret = process.env.JWT_SECRET || 'default_jwt_secret_emisa';

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Token không hợp lệ hoặc không có quyền truy cập.',
    });
  }
};

/**
 * Kiểm tra không chặn (non-blocking) xem request có đính kèm JWT hợp lệ hay không.
 * Dùng cho các endpoint Public có trả thêm dữ liệu nội bộ khi Admin gọi.
 */
const hasValidAdminToken = (req) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }

  const token = authHeader.split(' ')[1];
  const jwtSecret = process.env.JWT_SECRET || 'default_jwt_secret_emisa';

  try {
    jwt.verify(token, jwtSecret);
    return true;
  } catch {
    return false;
  }
};

module.exports = {
  verifyToken,
  hasValidAdminToken,
};
