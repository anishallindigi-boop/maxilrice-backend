'use strict';

const bcrypt = require('bcryptjs');
const { connectToDatabase } = require('../db');
const { Admin } = require('../models');
const {
  generateAdminToken, setAdminCookie, clearAdminCookie, getAdminFromRequest,
} = require('../auth');
const { plain } = require('../utils');

async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    await connectToDatabase();
    const admin = await Admin.findOne({ email }).select('+password');
    if (!admin) return res.status(401).json({ error: 'Invalid credentials' });
    if (!admin.isActive) return res.status(401).json({ error: 'Account is deactivated' });

    let valid = await admin.comparePassword(password);
    if (!valid) {
      const once = await bcrypt.hash(password, await bcrypt.genSalt(10));
      valid = await bcrypt.compare(once, admin.password);
      if (valid) admin.password = password;
    }
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    admin.lastLogin = new Date();
    await admin.save();

    const token = generateAdminToken({
      adminId: admin._id.toString(),
      email: admin.email,
      role: admin.role,
    });
    setAdminCookie(res, token);

    res.json({
      success: true,
      message: 'Login successful',
      admin: { id: admin._id.toString(), name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (error) {
    console.error('POST /api/admin/login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function logout(_req, res) {
  clearAdminCookie(res);
  res.json({ success: true, message: 'Logged out successfully' });
}

async function me(req, res) {
  try {
    const payload = getAdminFromRequest(req);
    if (!payload) return res.status(401).json({ error: 'Not authenticated' });

    await connectToDatabase();
    const admin = await Admin.findById(payload.adminId).select('-password').lean();
    if (!admin) return res.status(404).json({ error: 'Admin not found' });
    res.json({ admin: plain(admin) });
  } catch (error) {
    console.error('GET /api/admin/me error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function seed(req, res) {
  try {
    const { secret } = req.body || {};
    if (!process.env.ADMIN_SEED_SECRET || secret !== process.env.ADMIN_SEED_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await connectToDatabase();
    const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
    const existing = await Admin.findOne({ email });
    if (existing) {
      return res.json({
        success: true,
        message: 'Admin user already exists',
        admin: { id: existing._id.toString(), name: existing.name, email: existing.email },
      });
    }

    const admin = await Admin.create({
      name: 'Admin',
      email,
      password: process.env.ADMIN_PASSWORD || 'Admin@123',
      role: 'super_admin',
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Admin user created successfully',
      admin: { id: admin._id.toString(), name: admin.name, email: admin.email },
    });
  } catch (error) {
    console.error('POST /api/admin/seed error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { login, logout, me, seed };
