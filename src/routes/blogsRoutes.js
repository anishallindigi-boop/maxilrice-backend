'use strict';

const express = require('express');
const { requireAdmin } = require('../auth');
const controller = require('../controllers/blogsController');
const {
  listPublicBlogs,
  getBlogBySlug,
  listAdminBlogs,
  createAdminBlog,
  getAdminBlogById,
  updateAdminBlogById,
  deleteAdminBlogById,
  listAdminBlogCategories,
  createAdminBlogCategory,
  getAdminBlogCategoryById,
  updateAdminBlogCategoryById,
  deleteAdminBlogCategoryById,
} = controller;

const router = express.Router();

router.get('/blogs', listPublicBlogs);
router.get('/blogs/:slug', getBlogBySlug);

router.get('/admin/blogs', requireAdmin, listAdminBlogs);
router.post('/admin/blogs', requireAdmin, createAdminBlog);
router.get('/admin/blogs/:id', requireAdmin, getAdminBlogById);
router.put('/admin/blogs/:id', requireAdmin, updateAdminBlogById);
router.delete('/admin/blogs/:id', requireAdmin, deleteAdminBlogById);

router.get('/admin/blog-categories', requireAdmin, listAdminBlogCategories);
router.post('/admin/blog-categories', requireAdmin, createAdminBlogCategory);
router.get('/admin/blog-categories/:id', requireAdmin, getAdminBlogCategoryById);
router.put('/admin/blog-categories/:id', requireAdmin, updateAdminBlogCategoryById);
router.delete('/admin/blog-categories/:id', requireAdmin, deleteAdminBlogCategoryById);

module.exports = router;
