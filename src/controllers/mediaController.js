'use strict';

const path = require('path');
const fs = require('fs/promises');
const multer = require('multer');
const { connectToDatabase } = require('../db');
const { Media } = require('../models');
const { plain } = require('../utils');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// Uploaded files live in the Next.js public folder so both servers can serve /uploads/*
const uploadDir = path.resolve(__dirname, '../../my-app/public/uploads');

async function listAdminMedia(_req, res) {
  try {
    await connectToDatabase();
    const media = await Media.find().sort({ createdAt: -1 }).lean();
    res.json({ media: plain(media) });
  } catch (error) {
    console.error('GET /api/admin/media error:', error);
    res.status(500).json({ error: 'Failed' });
  }
}

async function uploadAdminMedia(req, res) {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    await fs.mkdir(uploadDir, { recursive: true });
    const filename = `${Date.now()}-${req.file.originalname.replaceAll(' ', '-')}`;
    await fs.writeFile(path.join(uploadDir, filename), req.file.buffer);

    await connectToDatabase();
    const media = await Media.create({
      filename,
      url: `/uploads/${filename}`,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });
    res.json({ success: true, media: plain(media) });
  } catch (error) {
    console.error('POST /api/admin/media error:', error);
    res.status(500).json({ error: error.message });
  }
}

module.exports = { listAdminMedia, uploadAdminMedia };
