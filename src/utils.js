'use strict';

const mongoose = require('mongoose');

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeSections(input) {
  if (!Array.isArray(input)) return [];
  const allowed = new Set([
    'hero', 'content', 'gallery', 'products', 'specifications',
    'features', 'faq', 'cta', 'blog', 'contact',
  ]);
  return input
    .filter((s) => s && typeof s === 'object' && allowed.has(s.type))
    .map((s, i) => ({
      _id: s._id || `sec_${Date.now().toString(36)}_${i}`,
      type: s.type,
      title: typeof s.title === 'string' ? s.title : '',
      subtitle: typeof s.subtitle === 'string' ? s.subtitle : '',
      content: typeof s.content === 'string' ? s.content : '',
      images: Array.isArray(s.images) ? s.images.filter((x) => typeof x === 'string') : [],
      settings: s.settings && typeof s.settings === 'object' ? s.settings : {},
      isVisible: s.isVisible !== false,
    }));
}

function normalizeSpecifications(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((s) => s && typeof s === 'object' && s.title && s.value)
    .map((s) => ({ title: String(s.title).trim(), value: String(s.value).trim() }));
}

function toArray(value) {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  if (typeof value === 'string' && value.trim()) {
    return value.split(',').map((v) => v.trim()).filter(Boolean);
  }
  return [];
}

function pagination(query, defaultLimit) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const skip = (page - 1) * limit;
  const build = (total) => ({ page, limit, total, pages: Math.ceil(total / limit) });
  return { page, limit, skip, build };
}

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(String(id || ''));
}

function plain(doc) {
  if (doc == null) return doc;
  return JSON.parse(JSON.stringify(doc));
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

module.exports = {
  slugify,
  normalizeSections,
  normalizeSpecifications,
  toArray,
  pagination,
  isValidId,
  plain,
  escapeHtml,
};
