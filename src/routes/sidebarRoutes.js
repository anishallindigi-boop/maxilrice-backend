'use strict';

const express = require('express');
const { requireAdmin } = require('../auth');
const controller = require('../controllers/sidebarController');
const {
  listPublicSidebarBlocks,
  listAdminSidebarBlocks,
  createAdminSidebarBlock,
  getAdminSidebarBlockById,
  updateAdminSidebarBlockById,
  deleteAdminSidebarBlockById,
} = controller;

const router = express.Router();

router.get('/sidebar', listPublicSidebarBlocks);
router.get('/admin/sidebar', requireAdmin, listAdminSidebarBlocks);
router.post('/admin/sidebar', requireAdmin, createAdminSidebarBlock);
router.get('/admin/sidebar/:id', requireAdmin, getAdminSidebarBlockById);
router.put('/admin/sidebar/:id', requireAdmin, updateAdminSidebarBlockById);
router.delete('/admin/sidebar/:id', requireAdmin, deleteAdminSidebarBlockById);

module.exports = router;
