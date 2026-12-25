'use strict';

const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const SystemSetting = require('../models/SystemSetting');
const {
  uploadPdfToCloudinary,
  getSignedRawDownloadUrl,
  deleteFromCloudinary,
} = require('../config/cloudinary');
const { cleanupTempFile } = require('../middleware/uploadMiddleware');

const POLICY_SETTING_KEY = 'policy_pdf';

// Default value khi key chưa tồn tại
const DEFAULTS = {
  contact_links: { facebook: '', zalo: '', address: '', mapUrl: '', mapEmbed: '' },
  policy_pdf: null,
  makeup_pricing_meta: {
    subtitle:
      'Vui lòng trao đổi trước về layout makeup và kiểu tóc mong muốn để EMISA tư vấn gói dịch vụ phù hợp.',
    footerNote: 'Cảm ơn bạn đã tin tưởng và lựa chọn EMISA. ♡',
  },
};

/**
 * Chuẩn hóa tên file UTF-8 (multer mặc định decode originalname theo latin1)
 */
const decodeOriginalFileName = (rawName = 'chinh-sach.pdf') => {
  try {
    const decoded = Buffer.from(rawName, 'latin1').toString('utf8');
    return decoded.replace(/[\r\n"]/g, '').trim() || 'chinh-sach.pdf';
  } catch {
    return 'chinh-sach.pdf';
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/settings/:key
// Trả về setting theo key. Nếu chưa tồn tại thì trả về default value.
// ─────────────────────────────────────────────────────────────────────────────
const getSetting = async (req, res) => {
  try {
    const { key } = req.params;
    const doc = await SystemSetting.findOne({ key }).lean();

    if (doc) {
      return res.json({ success: true, data: doc });
    }

    // Chưa tồn tại → trả về default
    const defaultValue = DEFAULTS[key] ?? null;
    return res.json({
      success: true,
      data: { key, value: defaultValue },
    });
  } catch (err) {
    console.error('[settingController] getSetting error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy cấu hình.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/settings/:key
// Upsert setting (tạo mới nếu chưa có, cập nhật nếu đã có).
// Body: { value: any }
// ─────────────────────────────────────────────────────────────────────────────
const upsertSetting = async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;

    if (value === undefined) {
      return res.status(400).json({ success: false, message: 'Thiếu trường value trong request body.' });
    }

    const doc = await SystemSetting.findOneAndUpdate(
      { key },
      { $set: { value } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    ).lean();

    res.json({ success: true, data: doc, message: 'Cấu hình đã được lưu.' });
  } catch (err) {
    console.error('[settingController] upsertSetting error:', err);
    res.status(500).json({ success: false, message: 'Lỗi server khi lưu cấu hình.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/settings/policy-pdf (Protected)
// Upload file PDF chính sách lên Cloudinary và lưu metadata vào SystemSetting
// ─────────────────────────────────────────────────────────────────────────────
const uploadPolicyPdf = async (req, res) => {
  const tempFilePath = req.file?.path;
  try {
    if (!tempFilePath) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn một file PDF chính sách để tải lên.',
      });
    }

    const existing = await SystemSetting.findOne({ key: POLICY_SETTING_KEY }).lean();
    const oldPublicId = existing?.value?.pdfPublicId;

    const uploaded = await uploadPdfToCloudinary(tempFilePath);
    const fileName = decodeOriginalFileName(req.file.originalname);

    const policyValue = {
      pdfUrl: uploaded.secure_url,
      pdfPublicId: uploaded.public_id,
      fileName,
      fileSize: req.file.size || uploaded.bytes || 0,
      updatedAt: new Date().toISOString(),
    };

    const doc = await SystemSetting.findOneAndUpdate(
      { key: POLICY_SETTING_KEY },
      { $set: { value: policyValue } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    ).lean();

    // Dọn file PDF cũ trên Cloudinary (không chặn luồng phản hồi)
    if (oldPublicId && oldPublicId !== uploaded.public_id) {
      deleteFromCloudinary(oldPublicId, 'raw').catch((err) => {
        console.warn('[uploadPolicyPdf] deleteFromCloudinary error:', err.message);
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Đã tải lên file PDF chính sách thành công.',
      data: doc,
    });
  } catch (err) {
    console.error('[settingController] uploadPolicyPdf error:', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Không thể tải file PDF lên Cloudinary.',
    });
  } finally {
    await cleanupTempFile(tempFilePath);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/settings/policy-pdf (Protected)
// Gỡ file PDF chính sách hiện tại khỏi Cloudinary và SystemSetting
// ─────────────────────────────────────────────────────────────────────────────
const deletePolicyPdf = async (_req, res) => {
  try {
    const existing = await SystemSetting.findOne({ key: POLICY_SETTING_KEY }).lean();
    const oldPublicId = existing?.value?.pdfPublicId;

    if (oldPublicId) {
      deleteFromCloudinary(oldPublicId, 'raw').catch((err) => {
        console.warn('[deletePolicyPdf] deleteFromCloudinary error:', err.message);
      });
    }

    await SystemSetting.deleteOne({ key: POLICY_SETTING_KEY });

    return res.status(200).json({
      success: true,
      message: 'Đã gỡ file PDF chính sách.',
      data: { key: POLICY_SETTING_KEY, value: null },
    });
  } catch (err) {
    console.error('[settingController] deletePolicyPdf error:', err);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi gỡ file PDF chính sách.',
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/settings/policy-pdf/file (Public)
// Stream trực tiếp file PDF từ Cloudinary về trình duyệt (0 buffering RAM,
// không bị CORS và tự động fallback signed URL nếu Cloudinary chặn tải PDF).
// ─────────────────────────────────────────────────────────────────────────────
const streamPolicyPdf = async (req, res) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);
  timeoutId.unref();

  const onClientClose = () => controller.abort();
  req.on('close', onClientClose);

  try {
    const doc = await SystemSetting.findOne({ key: POLICY_SETTING_KEY }).lean();
    const policy = doc?.value;

    if (!policy?.pdfUrl) {
      return res.status(404).json({
        success: false,
        message: 'Chưa có file PDF chính sách nào được tải lên.',
      });
    }

    const safeFileName = (policy.fileName || 'Chinh-sach-EMISA.pdf').replace(/[\r\n"]/g, '');
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';

    // Nếu là HEAD request (kiểm tra tồn tại), phản hồi nhanh không kéo file
    if (req.method === 'HEAD') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Cache-Control', 'public, max-age=300');
      return res.status(200).end();
    }

    let upstream = await fetch(policy.pdfUrl, { signal: controller.signal });

    // Nếu Cloudinary Free chặn delivery trực tiếp (401/403), tự động dùng signed download URL
    if ((upstream.status === 401 || upstream.status === 403) && policy.pdfPublicId) {
      const signedUrl = getSignedRawDownloadUrl(policy.pdfPublicId);
      if (signedUrl) {
        upstream = await fetch(signedUrl, { signal: controller.signal });
      }
    }

    if (!upstream.ok || !upstream.body) {
      return res.status(502).json({
        success: false,
        message: 'Không thể tải file PDF từ máy chủ lưu trữ.',
      });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="Chinh-sach-EMISA.pdf"; filename*=UTF-8''${encodeURIComponent(safeFileName)}`
    );
    res.setHeader('Cache-Control', 'public, max-age=300');

    const contentLength = upstream.headers.get('content-length');
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }

    await pipeline(Readable.fromWeb(upstream.body), res);
  } catch (err) {
    if (err.name === 'AbortError' || err.code === 'ERR_STREAM_PREMATURE_CLOSE') return;
    console.error('[settingController] streamPolicyPdf error:', err);
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: 'Lỗi server khi tải file PDF chính sách.',
      });
    }
  } finally {
    clearTimeout(timeoutId);
    req.off('close', onClientClose);
  }
};

module.exports = {
  getSetting,
  upsertSetting,
  uploadPolicyPdf,
  deletePolicyPdf,
  streamPolicyPdf,
};
