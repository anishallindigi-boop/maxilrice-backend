'use strict';

const express = require('express');
const multer = require('multer');
const { listAdminMedia, uploadAdminMedia, deleteAdminMedia } = require('../controllers/mediaController');
const { requireAdmin } = require('../auth');

const router = express.Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

router.get('/admin/media', requireAdmin, listAdminMedia);
router.post('/admin/media', requireAdmin, upload.single('file'), uploadAdminMedia);
router.delete('/admin/media/:id', requireAdmin, deleteAdminMedia);

module.exports = router;
