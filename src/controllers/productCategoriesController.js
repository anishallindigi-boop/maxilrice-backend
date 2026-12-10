'use strict';

const { connectToDatabase } = require('../db');
const { ProductCategory, Product } = require('../models');
const { slugify, isValidId, plain } = require('../utils');

function fields(body) {
  const {
    name, description, image, parentCategory, isActive, metaTitle, metaDescription,
  } = body || {};
  return {
    name,
    description: description || '',
    image: image || '',
    parentCategory: parentCategory || null,
    isActive: isActive !== false,
    metaTitle: metaTitle || '',
    metaDescription: metaDescription || '',
  };
}

async function listAdminProductCategories(_req, res) {
  try {
    await connectToDatabase();
    const categories = await ProductCategory.find()
      .populate('parentCategory')
      .sort({ createdAt: -1 })
      .lean();

    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    res.json({
      success: true,
      categories: plain(categories).map((c) => ({ ...c, productCount: countMap.get(String(c._id)) || 0 })),
    });
  } catch (error) {
    console.error('GET /api/admin/product-categories error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch categories' });
  }
}

async function createAdminProductCategory(req, res) {
  try {
    await connectToDatabase();
    const data = fields(req.body);
    if (!data.name) return res.status(400).json({ success: false, error: 'Name is required' });

    const slug = slugify(data.name);
    const existing = await ProductCategory.findOne({ slug });
    if (existing) return res.status(400).json({ success: false, error: 'Category already exists' });
    if (data.parentCategory && !isValidId(data.parentCategory)) {
      return res.status(400).json({ success: false, error: 'Invalid parent category ID' });
    }

    const category = await ProductCategory.create({ ...data, slug });
    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category: plain(category),
    });
  } catch (error) {
    console.error('POST /api/admin/product-categories error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: 'Category already exists' });
    }
    res.status(500).json({ success: false, error: 'Failed to create category' });
  }
}

async function getAdminProductCategoryById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }
    const category = await ProductCategory.findById(req.params.id).populate('parentCategory').lean();
    if (!category) return res.status(404).json({ success: false, error: 'Category not found' });
    res.json({ success: true, category: plain(category) });
  } catch (error) {
    console.error('GET /api/admin/product-categories/:id error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch category' });
  }
}

async function updateAdminProductCategoryById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }
    const data = fields(req.body);
    if (!data.name) return res.status(400).json({ success: false, error: 'Name is required' });

    const category = await ProductCategory.findByIdAndUpdate(
      req.params.id,
      { ...data, slug: slugify(data.name) },
      { returnDocument: 'after' }
    ).lean();

    if (!category) return res.status(404).json({ success: false, error: 'Category not found' });
    res.json({ success: true, message: 'Category updated successfully', category: plain(category) });
  } catch (error) {
    console.error('PUT /api/admin/product-categories/:id error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: 'Category with this name already exists' });
    }
    res.status(500).json({ success: false, error: 'Failed to update category' });
  }
}

async function deleteAdminProductCategoryById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }
    const category = await ProductCategory.findByIdAndDelete(req.params.id);
    if (!category) return res.status(404).json({ success: false, error: 'Category not found' });
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/admin/product-categories/:id error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete category' });
  }
}

module.exports = {
  listAdminProductCategories,
  createAdminProductCategory,
  getAdminProductCategoryById,
  updateAdminProductCategoryById,
  deleteAdminProductCategoryById,
};
