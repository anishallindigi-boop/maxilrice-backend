'use strict';

const express = require('express');
const authRoutes = require('./authRoutes');
const productsRoutes = require('./productsRoutes');
const productCategoriesRoutes = require('./productCategoriesRoutes');
const blogsRoutes = require('./blogsRoutes');
const enquiriesRoutes = require('./enquiriesRoutes');
const sidebarRoutes = require('./sidebarRoutes');
const navigationRoutes = require('./navigationRoutes');
const mediaRoutes = require('./mediaRoutes');

const router = express.Router();

router.use('/', authRoutes);
router.use('/', productsRoutes);
router.use('/', productCategoriesRoutes);
router.use('/', blogsRoutes);
router.use('/', enquiriesRoutes);
router.use('/', sidebarRoutes);
router.use('/', navigationRoutes);
router.use('/', mediaRoutes);

module.exports = router;
