'use strict';

const mongoose = require('mongoose');
const MakeupCategory = require('../models/MakeupCategory');
const MakeupService = require('../models/MakeupService');

const VALID_STYLES = ['numbered', 'list', 'surcharge'];
const VALID_PRICE_TYPES = ['fixed', 'range', 'custom'];

const handleServerError = (res, fn, error) => {
  console.error(`[${fn}] Error:`, error);

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu không hợp lệ.',
      errors: Object.values(error.errors).map((e) => e.message),
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Lỗi server nội bộ.',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
};

const parseNonNegativeNumber = (val, fieldLabel) => {
  if (val === undefined || val === null || val === '') {
    return { value: null };
  }
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) {
    return { error: `${fieldLabel} phải là số hợp lệ (>= 0).` };
  }
  return { value: num };
};

const parseOrderNumber = (val, fallback = 0) => {
  if (val === undefined || val === null || val === '') return fallback;
  const num = Number(val);
  return Number.isFinite(num) ? Math.floor(num) : fallback;
};

/**
 * Chuẩn hóa và kiểm tra dữ liệu giá của 1 dịch vụ makeup.
 */
const validateAndNormalizePrice = ({ priceType, price, priceMin, priceMax, priceText, unit }) => {
  const normalizedType = VALID_PRICE_TYPES.includes(priceType) ? priceType : 'fixed';
  const normalizedUnit = typeof unit === 'string' ? unit.trim() : '';

  if (normalizedType === 'fixed') {
    const parsed = parseNonNegativeNumber(price, 'Giá dịch vụ');
    if (parsed.error) return { error: parsed.error };
    if (parsed.value === null) {
      return { error: 'Vui lòng nhập giá tiền cho kiểu giá cố định.' };
    }
    return {
      priceType: 'fixed',
      price: parsed.value,
      priceMin: null,
      priceMax: null,
      priceText: '',
      unit: normalizedUnit,
    };
  }

  if (normalizedType === 'range') {
    const parsedMin = parseNonNegativeNumber(priceMin, 'Giá tối thiểu');
    if (parsedMin.error) return { error: parsedMin.error };
    const parsedMax = parseNonNegativeNumber(priceMax, 'Giá tối đa');
    if (parsedMax.error) return { error: parsedMax.error };

    if (parsedMin.value === null || parsedMax.value === null) {
      return { error: 'Vui lòng nhập đầy đủ giá tối thiểu và giá tối đa.' };
    }
    if (parsedMax.value < parsedMin.value) {
      return { error: 'Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu.' };
    }

    return {
      priceType: 'range',
      price: null,
      priceMin: parsedMin.value,
      priceMax: parsedMax.value,
      priceText: '',
      unit: normalizedUnit,
    };
  }

  return {
    priceType: 'custom',
    price: null,
    priceMin: null,
    priceMax: null,
    priceText: typeof priceText === 'string' ? priceText.trim() : '',
    unit: normalizedUnit,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/makeup-services
// Query: ?isPublic=true (chỉ trả về các hạng mục & dịch vụ đang hiển thị)
// ─────────────────────────────────────────────────────────────────────────────
const getMakeupPricing = async (req, res) => {
  try {
    const isPublic = req.query.isPublic === 'true';

    const categoryFilter = isPublic ? { isHidden: { $ne: true } } : {};
    const serviceFilter = isPublic ? { isHidden: { $ne: true } } : {};

    const [categories, services] = await Promise.all([
      MakeupCategory.find(categoryFilter).sort({ order: 1, createdAt: 1 }).lean(),
      MakeupService.find(serviceFilter).sort({ order: 1, createdAt: 1 }).lean(),
    ]);

    const itemsByCategory = new Map();
    services.forEach((svc) => {
      const catId = String(svc.categoryId);
      if (!itemsByCategory.has(catId)) {
        itemsByCategory.set(catId, []);
      }
      itemsByCategory.get(catId).push(svc);
    });

    const groupedCategories = categories
      .map((cat) => ({
        ...cat,
        items: itemsByCategory.get(String(cat._id)) || [],
      }))
      .filter((cat) => !isPublic || cat.items.length > 0);

    return res.status(200).json({
      success: true,
      data: {
        categories: groupedCategories,
      },
    });
  } catch (error) {
    return handleServerError(res, 'getMakeupPricing', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/makeup-services/categories (Protected)
// ─────────────────────────────────────────────────────────────────────────────
const createCategory = async (req, res) => {
  try {
    const { name, displayStyle, note, order, isHidden } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên hạng mục.',
      });
    }

    const normalizedStyle = VALID_STYLES.includes(displayStyle) ? displayStyle : 'list';

    let nextOrder = parseOrderNumber(order, null);
    if (nextOrder === null) {
      const lastCat = await MakeupCategory.findOne().sort({ order: -1 }).select('order').lean();
      nextOrder = lastCat ? (lastCat.order || 0) + 1 : 1;
    }

    const created = await MakeupCategory.create({
      name: name.trim(),
      displayStyle: normalizedStyle,
      note: typeof note === 'string' ? note.trim() : '',
      order: nextOrder,
      isHidden: isHidden !== undefined ? Boolean(isHidden) : false,
    });

    return res.status(201).json({
      success: true,
      message: 'Đã thêm hạng mục mới.',
      data: { ...created.toObject(), items: [] },
    });
  } catch (error) {
    return handleServerError(res, 'createCategory', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/makeup-services/categories/:id (Protected)
// ─────────────────────────────────────────────────────────────────────────────
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID hạng mục không hợp lệ.' });
    }

    const { name, displayStyle, note, order, isHidden } = req.body;
    const updateFields = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ success: false, message: 'Tên hạng mục không được để trống.' });
      }
      updateFields.name = name.trim();
    }

    if (displayStyle !== undefined) {
      if (!VALID_STYLES.includes(displayStyle)) {
        return res.status(400).json({ success: false, message: 'Kiểu hiển thị không hợp lệ.' });
      }
      updateFields.displayStyle = displayStyle;
    }

    if (note !== undefined) {
      updateFields.note = typeof note === 'string' ? note.trim() : '';
    }

    if (order !== undefined) {
      updateFields.order = parseOrderNumber(order, 0);
    }

    if (isHidden !== undefined) {
      updateFields.isHidden = Boolean(isHidden);
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ success: false, message: 'Không có trường nào được cập nhật.' });
    }

    const updated = await MakeupCategory.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hạng mục.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Đã cập nhật hạng mục.',
      data: updated,
    });
  } catch (error) {
    return handleServerError(res, 'updateCategory', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/makeup-services/categories/:id (Protected)
// ─────────────────────────────────────────────────────────────────────────────
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID hạng mục không hợp lệ.' });
    }

    const deleted = await MakeupCategory.findByIdAndDelete(id).lean();
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hạng mục.' });
    }

    const deletedItems = await MakeupService.deleteMany({ categoryId: id });

    return res.status(200).json({
      success: true,
      message: `Đã xóa hạng mục "${deleted.name}"${deletedItems.deletedCount ? ` và ${deletedItems.deletedCount} dịch vụ bên trong` : ''}.`,
    });
  } catch (error) {
    return handleServerError(res, 'deleteCategory', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/makeup-services/items (Protected)
// ─────────────────────────────────────────────────────────────────────────────
const createServiceItem = async (req, res) => {
  try {
    const {
      categoryId,
      name,
      priceType,
      price,
      priceMin,
      priceMax,
      priceText,
      unit,
      description,
      order,
      isHidden,
    } = req.body;

    if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn hạng mục hợp lệ.' });
    }

    const categoryExists = await MakeupCategory.exists({ _id: categoryId });
    if (!categoryExists) {
      return res.status(404).json({ success: false, message: 'Hạng mục không tồn tại.' });
    }

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tên dịch vụ.' });
    }

    const priceData = validateAndNormalizePrice({
      priceType,
      price,
      priceMin,
      priceMax,
      priceText,
      unit,
    });
    if (priceData.error) {
      return res.status(400).json({ success: false, message: priceData.error });
    }

    let nextOrder = parseOrderNumber(order, null);
    if (nextOrder === null) {
      const lastItem = await MakeupService.findOne({ categoryId })
        .sort({ order: -1 })
        .select('order')
        .lean();
      nextOrder = lastItem ? (lastItem.order || 0) + 1 : 1;
    }

    const created = await MakeupService.create({
      categoryId,
      name: name.trim(),
      ...priceData,
      description: typeof description === 'string' ? description.trim() : '',
      order: nextOrder,
      isHidden: isHidden !== undefined ? Boolean(isHidden) : false,
    });

    return res.status(201).json({
      success: true,
      message: 'Đã thêm dịch vụ makeup mới.',
      data: created,
    });
  } catch (error) {
    return handleServerError(res, 'createServiceItem', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/makeup-services/items/:id (Protected)
// ─────────────────────────────────────────────────────────────────────────────
const updateServiceItem = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID dịch vụ không hợp lệ.' });
    }

    const current = await MakeupService.findById(id).lean();
    if (!current) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy dịch vụ.' });
    }

    const {
      categoryId,
      name,
      priceType,
      price,
      priceMin,
      priceMax,
      priceText,
      unit,
      description,
      order,
      isHidden,
    } = req.body;

    const updateFields = {};

    if (categoryId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        return res.status(400).json({ success: false, message: 'ID hạng mục không hợp lệ.' });
      }
      const categoryExists = await MakeupCategory.exists({ _id: categoryId });
      if (!categoryExists) {
        return res.status(404).json({ success: false, message: 'Hạng mục không tồn tại.' });
      }
      updateFields.categoryId = categoryId;
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ success: false, message: 'Tên dịch vụ không được để trống.' });
      }
      updateFields.name = name.trim();
    }

    const hasPriceUpdate =
      priceType !== undefined ||
      price !== undefined ||
      priceMin !== undefined ||
      priceMax !== undefined ||
      priceText !== undefined ||
      unit !== undefined;

    if (hasPriceUpdate) {
      const priceData = validateAndNormalizePrice({
        priceType: priceType !== undefined ? priceType : current.priceType,
        price: price !== undefined ? price : current.price,
        priceMin: priceMin !== undefined ? priceMin : current.priceMin,
        priceMax: priceMax !== undefined ? priceMax : current.priceMax,
        priceText: priceText !== undefined ? priceText : current.priceText,
        unit: unit !== undefined ? unit : current.unit,
      });
      if (priceData.error) {
        return res.status(400).json({ success: false, message: priceData.error });
      }
      Object.assign(updateFields, priceData);
    }

    if (description !== undefined) {
      updateFields.description = typeof description === 'string' ? description.trim() : '';
    }

    if (order !== undefined) {
      updateFields.order = parseOrderNumber(order, 0);
    }

    if (isHidden !== undefined) {
      updateFields.isHidden = Boolean(isHidden);
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ success: false, message: 'Không có trường nào được cập nhật.' });
    }

    const updated = await MakeupService.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    return res.status(200).json({
      success: true,
      message: 'Đã cập nhật dịch vụ.',
      data: updated,
    });
  } catch (error) {
    return handleServerError(res, 'updateServiceItem', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/makeup-services/items/:id (Protected)
// ─────────────────────────────────────────────────────────────────────────────
const deleteServiceItem = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'ID dịch vụ không hợp lệ.' });
    }

    const deleted = await MakeupService.findByIdAndDelete(id).lean();
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy dịch vụ.' });
    }

    return res.status(200).json({
      success: true,
      message: `Đã xóa dịch vụ "${deleted.name}".`,
    });
  } catch (error) {
    return handleServerError(res, 'deleteServiceItem', error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/makeup-services/seed-sample (Protected)
// Khởi tạo bảng giá mẫu chuẩn EMISA Makeup Studio (chỉ tạo khi trống hoặc replace=true)
// ─────────────────────────────────────────────────────────────────────────────
const SAMPLE_DATA = [
  {
    name: 'MAKEUP SERVICES',
    displayStyle: 'numbered',
    note: '',
    order: 1,
    items: [
      {
        name: 'Makeup Basic',
        priceType: 'fixed',
        price: 600000,
        unit: '',
        description: 'Makeup theo layout cơ bản.\nBao gồm tạo kiểu tóc nhẹ nhàng.',
        order: 1,
      },
      {
        name: 'Makeup Premium',
        priceType: 'range',
        priceMin: 850000,
        priceMax: 1500000,
        unit: '',
        description:
          'Makeup theo layout yêu cầu.\nGiá tùy thuộc vào độ phức tạp của layout.\nBao gồm hairstylist riêng.',
        order: 2,
      },
      {
        name: 'Bridal Makeup',
        priceType: 'fixed',
        price: 2900000,
        unit: '',
        description:
          'Makeup cô dâu.\nBao gồm tạo kiểu tóc cưới.\nChưa bao gồm chi phí thuê tóc giả và phụ kiện tóc.',
        order: 3,
      },
    ],
  },
  {
    name: 'DỊCH VỤ ĐI KÈM',
    displayStyle: 'list',
    note: 'Take care được tính theo thời gian và lịch trình thực tế.',
    order: 2,
    items: [
      {
        name: 'Makeup & làm tóc chú rể',
        priceType: 'fixed',
        price: 400000,
        unit: '',
        description: '',
        order: 1,
      },
      {
        name: 'Thay kiểu tóc cô dâu',
        priceType: 'fixed',
        price: 400000,
        unit: '',
        description: '',
        order: 2,
      },
      {
        name: 'Dặm makeup cô dâu',
        priceType: 'fixed',
        price: 350000,
        unit: '',
        description: '',
        order: 3,
      },
      {
        name: 'Thuê tóc phím / tóc giả thật',
        priceType: 'range',
        priceMin: 250000,
        priceMax: 1000000,
        unit: '',
        description: '',
        order: 4,
      },
      {
        name: 'Take care sau makeup',
        priceType: 'fixed',
        price: 80000,
        unit: '/giờ',
        description: '',
        order: 5,
      },
    ],
  },
  {
    name: 'PHỤ PHÍ',
    displayStyle: 'surcharge',
    note: '',
    order: 3,
    items: [
      {
        name: 'Phí di chuyển',
        priceType: 'custom',
        priceText: '',
        unit: '',
        description:
          'Chưa bao gồm trong giá dịch vụ, tính theo khu vực và quãng đường di chuyển hai chiều.',
        order: 1,
      },
      {
        name: 'Phụ phí ngoài giờ',
        priceType: 'fixed',
        price: 120000,
        unit: '/lịch hẹn',
        description: 'đối với các lịch makeup từ 22:00 – 06:30 sáng.',
        order: 2,
      },
    ],
  },
];

const seedSamplePricing = async (req, res) => {
  try {
    const existingCount = await MakeupCategory.countDocuments();
    if (existingCount > 0 && !req.body?.replace) {
      return res.status(409).json({
        success: false,
        message: 'Bảng giá hiện đã có dữ liệu. Vui lòng xóa dữ liệu cũ hoặc xác nhận ghi đè.',
      });
    }

    if (req.body?.replace) {
      await Promise.all([MakeupService.deleteMany({}), MakeupCategory.deleteMany({})]);
    }

    const createdCategories = [];
    for (const catDef of SAMPLE_DATA) {
      const cat = await MakeupCategory.create({
        name: catDef.name,
        displayStyle: catDef.displayStyle,
        note: catDef.note,
        order: catDef.order,
        isHidden: false,
      });

      const itemsToInsert = catDef.items.map((item) => ({
        categoryId: cat._id,
        name: item.name,
        priceType: item.priceType,
        price: item.price ?? null,
        priceMin: item.priceMin ?? null,
        priceMax: item.priceMax ?? null,
        priceText: item.priceText ?? '',
        unit: item.unit ?? '',
        description: item.description ?? '',
        order: item.order,
        isHidden: false,
      }));

      const items = await MakeupService.insertMany(itemsToInsert);
      createdCategories.push({
        ...cat.toObject(),
        items: items.map((doc) => doc.toObject()),
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Đã khởi tạo bảng giá dịch vụ Makeup mẫu thành công.',
      data: {
        categories: createdCategories,
      },
    });
  } catch (error) {
    return handleServerError(res, 'seedSamplePricing', error);
  }
};

module.exports = {
  getMakeupPricing,
  createCategory,
  updateCategory,
  deleteCategory,
  createServiceItem,
  updateServiceItem,
  deleteServiceItem,
  seedSamplePricing,
};
