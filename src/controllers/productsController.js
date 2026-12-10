'use strict';

const { connectToDatabase } = require('../db');
const { Product, ProductCategory } = require('../models');
const {
  slugify, normalizeSections, normalizeSpecifications, toArray,
  pagination, isValidId, plain,
} = require('../utils');

async function listPublicProducts(req, res) {
  try {
    await connectToDatabase();
    const { page, limit, skip, build } = pagination(req.query, 10);
    const { search = '', category = '' } = req.query;

    const query = { isActive: true };
    if (search) {
      query.$or = [{ name: { $regex: String(search), $options: 'i' } }];
    }
    if (category) query.category = category;

    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Product.countDocuments(query);

    res.json({ success: true, products: plain(products), pagination: build(total) });
  } catch (error) {
    console.error('GET /api/products error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

async function getProductBySlug(req, res) {
  try {
    await connectToDatabase();
    const product = await Product.findOne({ slug: req.params.slug })
      .populate('category', 'name slug')
      .populate('parentProduct', 'name slug featuredImage')
      .lean();

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    const subProducts = await Product.find({ parentProduct: product._id, isActive: true })
      .select('name slug featuredImage shortDescription cardLabel')
      .sort({ name: 1 })
      .lean();

    res.json({ success: true, product: plain({ ...product, subProducts }) });
  } catch (error) {
    console.error('GET /api/products/:slug error:', error);
    res.status(500).json({ success: false, error: 'Server error' });
  }
}

async function listCategories(_req, res) {
  try {
    await connectToDatabase();
    const categories = await ProductCategory.find({ isActive: true })
      .sort({ name: 1 })
      .lean();

    const counts = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    res.json({
      success: true,
      categories: plain(categories).map((c) => ({
        ...c,
        productCount: countMap.get(String(c._id)) || 0,
      })),
    });
  } catch (error) {
    console.error('GET /api/categories error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch categories' });
  }
}

async function listAdminProducts(req, res) {
  try {
    await connectToDatabase();
    const { page, limit, skip, build } = pagination(req.query, 10);
    const { search = '', category = '', includeSub = 'false', isActive } = req.query;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: String(search), $options: 'i' } },
        { shortDescription: { $regex: String(search), $options: 'i' } },
      ];
    }
    if (category) query.category = category;
    if (includeSub === 'true') query.parentProduct = null;
    if (isActive === 'true' || isActive === 'false') query.isActive = isActive === 'true';

    const products = await Product.find(query)
      .populate('category', 'name slug')
      .populate('parentProduct', '_id name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Product.countDocuments(query);

    const withChildren = await Promise.all(
      products.map(async (product) => {
        const subProducts = await Product.find({ parentProduct: product._id })
          .select('name slug featuredImage shortDescription isActive featured')
          .sort({ name: 1 })
          .lean();
        return { ...plain(product), subProducts: plain(subProducts) };
      })
    );

    res.json({ success: true, products: withChildren, pagination: build(total) });
  } catch (error) {
    console.error('GET /api/admin/products error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

function normalizeProductPayload(data) {
  const payload = { ...data };
  if (!payload.slug && payload.name) payload.slug = slugify(payload.name);
  else if (payload.slug) payload.slug = slugify(payload.slug);

  payload.specifications = normalizeSpecifications(payload.specifications);
  payload.sections = normalizeSections(payload.sections);
  payload.features = toArray(payload.features);
  payload.exportMarkets = toArray(payload.exportMarkets);
  payload.packagingTypes = toArray(payload.packagingTypes);
  payload.keywords = toArray(payload.keywords);
  payload.images = toArray(payload.images);

  if (!payload.parentProduct) payload.parentProduct = null;
  return payload;
}

async function createAdminProduct(req, res) {
  try {
    await connectToDatabase();
    const payload = normalizeProductPayload(req.body || {});

    for (const field of ['name', 'description', 'category']) {
      if (!payload[field]) return res.status(400).json({ error: `${field} is required` });
    }
    if (!isValidId(payload.category)) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }
    if (payload.parentProduct && !isValidId(payload.parentProduct)) {
      return res.status(400).json({ error: 'Invalid parent product ID' });
    }

    const product = await Product.create(payload);
    res.status(201).json({ success: true, product: plain(product), message: 'Product created successfully' });
  } catch (error) {
    console.error('POST /api/admin/products error:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        error: 'Validation failed',
        details: Object.values(error.errors).map((e) => e.message),
      });
    }
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Product with this slug already exists' });
    }
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
}

async function getAdminProductById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Product not found' });
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, product: plain(product) });
  } catch (error) {
    console.error('GET /api/admin/products/:id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function updateAdminProductById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Product not found' });

    const existing = await Product.findById(req.params.id).select('name slug').lean();
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    const data = normalizeProductPayload(req.body || {});
    if (data.name && data.name !== existing.name) data.slug = slugify(data.name);
    else if (data.slug) data.slug = slugify(data.slug);
    else delete data.slug;

    const product = await Product.findByIdAndUpdate(req.params.id, data, {
      returnDocument: 'after',
      runValidators: true,
    }).lean();

    res.json({ success: true, product: plain(product), message: 'Product updated successfully' });
  } catch (error) {
    console.error('PUT /api/admin/products/:id error:', error);
    if (error.code === 11000) return res.status(400).json({ error: 'Product with this slug already exists' });
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function deleteAdminProductById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Product not found' });
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    // Sub-products orphaned by the delete are re-parented to null so they stay visible.
    await Product.updateMany({ parentProduct: product._id }, { $set: { parentProduct: null } });
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/admin/products/:id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  listPublicProducts,
  getProductBySlug,
  listCategories,
  listAdminProducts,
  createAdminProduct,
  getAdminProductById,
  updateAdminProductById,
  deleteAdminProductById,
};
