'use strict';

const mongoose = require('mongoose');

const blogCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, unique: true, lowercase: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    metaTitle: { type: String, default: '' },
    metaDescription: { type: String, default: '' },
  },
  { timestamps: true }
);

blogCategorySchema.pre('save', function () {
  if (this.name) {
    this.slug = String(this.name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
});

const BlogCategory =
  mongoose.models.BlogCategory || mongoose.model('BlogCategory', blogCategorySchema);

module.exports = BlogCategory;
module.exports.BlogCategoryModel = BlogCategory;
module.exports.default = BlogCategory;
module.exports.blogCategorySchema = blogCategorySchema;
module.exports.defaultBlogCategorySchema = blogCategorySchema;
