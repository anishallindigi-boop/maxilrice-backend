'use strict';

const path = require('path');
const fs = require('fs/promises');
const multer = require('multer');
const { connectToDatabase } = require('../db');
const { Media } = require('../models');
const { plain } = require('../utils');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// Uploaded files live inside the backend folder and are served via the API (/api/uploads/*)
const uploadDir = path.resolve(__dirname, '../../uploads');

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
      url: `/api/uploads/${filename}`,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });
    res.json({ success: true, media: plain(media) });
  } catch (error) {
    console.error('POST /api/admin/media error:', error);
    res.status(500).json({ error: error.message });
  }
}

async function deleteAdminMedia(req, res) {
  try {
    await connectToDatabase();
    const media = await Media.findById(req.params.id);
    if (!media) return res.status(404).json({ error: 'Media not found' });
    try {
      await fs.unlink(path.join(uploadDir, media.filename));
    } catch (fileError) {
      console.warn('Media file remove failed:', media.filename, fileError.message);
    }
    await media.deleteOne();
    res.json({ success: true, message: 'Media deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/admin/media error:', error);
    res.status(500).json({ error: 'Failed to delete media' });
  }
}

module.exports = { listAdminMedia, uploadAdminMedia, deleteAdminMedia };
