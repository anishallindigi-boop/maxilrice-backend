'use strict';

const express = require('express');
const { requireAdmin } = require('../auth');
const controller = require('../controllers/productsController');
const {
  listPublicProducts,
  getProductBySlug,
  listCategories,
  listAdminProducts,
  createAdminProduct,
  getAdminProductById,
  updateAdminProductById,
  deleteAdminProductById,
} = controller;

const router = express.Router();

router.get('/products', listPublicProducts);
router.get('/products/:slug', getProductBySlug);
router.get('/categories', listCategories);

router.get('/admin/products', requireAdmin, listAdminProducts);
router.post('/admin/products', requireAdmin, createAdminProduct);
router.get('/admin/products/:id', requireAdmin, getAdminProductById);
router.put('/admin/products/:id', requireAdmin, updateAdminProductById);
router.delete('/admin/products/:id', requireAdmin, deleteAdminProductById);

module.exports = router;
