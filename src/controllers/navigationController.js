'use strict';

const { connectToDatabase } = require('../db');
const { ProductCategory, Product } = require('../models');
const { plain } = require('../utils');

async function listNavigation(_req, res) {
  try {
    await connectToDatabase();
    const categories = await ProductCategory.find({ isActive: true })
      .select('name slug')
      .sort({ name: 1 })
      .lean();
    const parents = await Product.find({ parentProduct: null, isActive: true })
      .select('_id name slug category featuredImage')
      .sort({ name: 1 })
      .lean();
    const children = await Product.find({ parentProduct: { $ne: null }, isActive: true })
      .select('_id name slug parentProduct featuredImage')
      .sort({ name: 1 })
      .lean();

    const childrenByParent = new Map();
    for (const child of children) {
      const key = String(child.parentProduct);
      if (!childrenByParent.has(key)) childrenByParent.set(key, []);
      childrenByParent.get(key).push({
        _id: child._id,
        name: child.name,
        slug: child.slug,
        featuredImage: child.featuredImage,
      });
    }

    const navigation = categories.map((category) => ({
      category: { _id: category._id, name: category.name, slug: category.slug },
      products: parents
        .filter((parent) => String(parent.category) === String(category._id))
        .map((parent) => ({
          _id: parent._id,
          name: parent.name,
          slug: parent.slug,
          featuredImage: parent.featuredImage,
          subProducts: childrenByParent.get(String(parent._id)) || [],
        })),
    }));

    res.json({ success: true, navigation: plain(navigation) });
  } catch (error) {
    console.error('GET /api/navigation error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch navigation' });
  }
}

module.exports = { listNavigation };
