'use strict';

const express = require('express');
const { listAdminMedia, uploadAdminMedia } = require('../controllers/mediaController');
const { requireAdmin } = require('../auth');

const router = express.Router();

router.get('/admin/media', requireAdmin, listAdminMedia);
router.post('/admin/media', requireAdmin, uploadAdminMedia);

module.exports = router;
