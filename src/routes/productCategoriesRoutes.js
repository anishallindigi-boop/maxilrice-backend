'use strict';

const express = require('express');
const { requireAdmin } = require('../auth');
const controller = require('../controllers/productCategoriesController');
const {
  listAdminProductCategories,
  createAdminProductCategory,
  getAdminProductCategoryById,
  updateAdminProductCategoryById,
  deleteAdminProductCategoryById,
} = controller;

const router = express.Router();

router.get('/admin/product-categories', requireAdmin, listAdminProductCategories);
router.post('/admin/product-categories', requireAdmin, createAdminProductCategory);
router.get('/admin/product-categories/:id', requireAdmin, getAdminProductCategoryById);
router.put('/admin/product-categories/:id', requireAdmin, updateAdminProductCategoryById);
router.delete('/admin/product-categories/:id', requireAdmin, deleteAdminProductCategoryById);

module.exports = router;
