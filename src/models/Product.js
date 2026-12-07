'use strict';

const mongoose = require('mongoose');
const { ProductCategory } = require('./ProductCategory');

const specificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: false, trim: true },
    value: { type: String, required: false, trim: true },
  },
  { _id: false }
);

const sectionSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    type: { type: String, required: true, enum: ['hero', 'content', 'gallery', 'products', 'specifications', 'features', 'faq', 'cta', 'blog', 'contact'] },
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    content: { type: String, default: '' },
    images: [{ type: String }],
    settings: { type: mongoose.Schema.Types.Mixed, default: {} },
    isVisible: { type: Boolean, default: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, lowercase: true, trim: true },
    shortDescription: { type: String },
    description: { type: String, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductCategory', required: true },
    parentProduct: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    featuredImage: { type: String, default: '' },
    images: [{ type: String }],
    specifications: [specificationSchema],
    features: [{ type: String, trim: true }],
    packagingTypes: [{ type: String, trim: true }],
    exportMarkets: [{ type: String, trim: true }],
    sections: { type: [sectionSchema], default: [] },
    cardLabel: { type: String, default: '' },
    metaTitle: { type: String },
    metaDescription: { type: String },
    keywords: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.pre('save', function () {
  if (this.isModified('name')) {
    this.slug = String(this.name || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
});

const Product = mongoose.models.Product || mongoose.model('Product', productSchema);

module.exports = Product;
module.exports.ProductModel = Product;
module.exports.productSchema = productSchema;
module.exports.specificationSchema = specificationSchema;
module.exports.sectionSchema = sectionSchema;
module.exports.ProductCategory = ProductCategory;
module.exports.default = Product;
