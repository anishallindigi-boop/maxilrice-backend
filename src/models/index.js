'use strict';

const Admin = require('./Admin');
const ProductCategory = require('./ProductCategory');
const Product = require('./Product');
const BlogCategory = require('./BlogCategory');
const Blog = require('./Blog');
const Enquiry = require('./Enquiry');
const Media = require('./Media');
const SidebarBlock = require('./SidebarBlock');

const models = {
  Admin,
  ProductCategory,
  Product,
  BlogCategory,
  Blog,
  Enquiry,
  Media,
  SidebarBlock,
};

module.exports = models;
module.exports.AdminModel = Admin;
module.exports.ProductCategoryModel = ProductCategory;
module.exports.ProductModel = Product;
module.exports.BlogCategoryModel = BlogCategory;
module.exports.BlogModel = Blog;
module.exports.EnquiryModel = Enquiry;
module.exports.MediaModel = Media;
module.exports.SidebarBlockModel = SidebarBlock;
module.exports.default = models;
