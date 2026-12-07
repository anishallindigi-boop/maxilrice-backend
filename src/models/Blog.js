'use strict';

const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    excerpt: { type: String, required: true },
    content: { type: String, required: true },
    featuredImage: { type: String, required: true },
    images: [{ type: String }],
    author: { type: String, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'BlogCategory', required: false },
    tags: [{ type: String }],
    readTime: { type: Number, default: 5 },
    isPublished: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    metaTitle: { type: String },
    metaDescription: { type: String },
    keywords: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

const Blog = mongoose.models.Blog || mongoose.model('Blog', blogSchema);

module.exports = Blog;
module.exports.BlogModel = Blog;
module.exports.default = Blog;
module.exports.blogSchema = blogSchema;
module.exports.defaultBlogSchema = blogSchema;
