'use strict';

const express = require('express');
const { requireAdmin } = require('../auth');
const controller = require('../controllers/enquiriesController');
const {
  submitEnquiry,
  listAdminEnquiries,
  getAdminEnquiryById,
  updateAdminEnquiryById,
  deleteAdminEnquiryById,
} = controller;

const router = express.Router();

router.post('/enquiries', submitEnquiry);
router.get('/enquiries', requireAdmin, listAdminEnquiries);
router.get('/enquiries/:id', requireAdmin, getAdminEnquiryById);
router.put('/enquiries/:id', requireAdmin, updateAdminEnquiryById);
router.delete('/enquiries/:id', requireAdmin, deleteAdminEnquiryById);

module.exports = router;
