'use strict';

const mongoose = require('mongoose');

const productCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    parentCategory: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductCategory', default: null },
    isActive: { type: Boolean, default: true },
    productCount: { type: Number, default: 0 },
    metaTitle: { type: String, default: '' },
    metaDescription: { type: String, default: '' },
  },
  { timestamps: true }
);

productCategorySchema.pre('save', function () {
  if (this.isModified('name')) {
    this.slug = String(this.name || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
});

const ProductCategory =
  mongoose.models.ProductCategory || mongoose.model('ProductCategory', productCategorySchema);

module.exports = ProductCategory;
module.exports.ProductCategoryModel = ProductCategory;
module.exports.default = ProductCategory;
