'use strict';

const { connectToDatabase } = require('../db');
const { SidebarBlock, Product } = require('../models');
const { isValidId, plain } = require('../utils');

async function listPublicSidebarBlocks(_req, res) {
  try {
    await connectToDatabase();
    const blocks = await SidebarBlock.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean();
    const parents = await Product.find({ parentProduct: null, isActive: true })
      .select('_id name slug category')
      .sort({ name: 1 })
      .lean();
    const children = await Product.find({ parentProduct: { $ne: null }, isActive: true })
      .select('_id name slug parentProduct')
      .sort({ name: 1 })
      .lean();

    const childrenByParent = new Map();
    for (const child of children) {
      const key = String(child.parentProduct);
      if (!childrenByParent.has(key)) childrenByParent.set(key, []);
      childrenByParent.get(key).push(child);
    }

    const result = blocks.map((block) => {
      const categoryId = block.category && block.category._id ? String(block.category._id) : String(block.category || '');
      const autoLinks = parents
        .filter((parent) => String(parent.category) === categoryId)
        .map((parent) => ({
          label: parent.name,
          url: `/products/${parent.slug}`,
          children: (childrenByParent.get(String(parent._id)) || []).map((child) => ({
            label: child.name,
            url: `/products/${child.slug}`,
            children: [],
          })),
        }));

      const manualLinks = (block.links || []).map((link) => ({
        label: link.label,
        url: link.url || '',
        children: (link.children || []).map((child) => ({ label: child.label, url: child.url || '', children: [] })),
      }));

      return { _id: String(block._id), title: block.title, links: [...autoLinks, ...manualLinks] };
    });

    res.json({ success: true, blocks: result });
  } catch (error) {
    console.error('GET /api/sidebar error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch sidebar' });
  }
}

async function listAdminSidebarBlocks(_req, res) {
  try {
    await connectToDatabase();
    const blocks = await SidebarBlock.find()
      .populate('category', 'name slug')
      .sort({ order: 1, createdAt: 1 })
      .lean();
    res.json({ success: true, blocks: plain(blocks) });
  } catch (error) {
    console.error('GET /api/admin/sidebar error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch sidebar' });
  }
}

async function createAdminSidebarBlock(req, res) {
  try {
    await connectToDatabase();
    const data = req.body || {};
    if (!String(data.title || '').trim()) return res.status(400).json({ error: 'Title is required' });

    const order = typeof data.order === 'number'
      ? data.order
      : await SidebarBlock.countDocuments();

    const block = await SidebarBlock.create({
      title: String(data.title).trim(),
      category: data.category || null,
      links: Array.isArray(data.links) ? data.links : [],
      isActive: data.isActive !== false,
      order,
    });
    res.status(201).json({ success: true, block: plain(block), message: 'Sidebar block created' });
  } catch (error) {
    console.error('POST /api/admin/sidebar error:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
}

async function getAdminSidebarBlockById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Block not found' });
    const block = await SidebarBlock.findById(req.params.id).populate('category', 'name slug').lean();
    if (!block) return res.status(404).json({ error: 'Block not found' });
    res.json({ success: true, block: plain(block) });
  } catch (error) {
    console.error('GET /api/admin/sidebar/:id error:', error);
    res.status(500).json({ error: 'Failed to fetch block' });
  }
}

async function updateAdminSidebarBlockById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Block not found' });

    const data = req.body || {};
    const update = {
      title: data.title,
      category: data.category && typeof data.category === 'object'
        ? (data.category._id || null)
        : (data.category || null),
      isActive: data.isActive !== false,
    };
    if (Array.isArray(data.links)) {
      update.links = data.links.map((link) => ({
        label: link.label || '',
        url: link.url || '',
        product: link.product || null,
        children: Array.isArray(link.children)
          ? link.children.map((child) => ({ label: child.label || '', url: child.url || '' }))
          : [],
      }));
    }
    if (typeof data.order === 'number') update.order = data.order;

    const block = await SidebarBlock.findByIdAndUpdate(req.params.id, update, {
      returnDocument: 'after', runValidators: true,
    }).populate('category', 'name slug');

    if (!block) return res.status(404).json({ error: 'Block not found' });
    res.json({ success: true, block: plain(block), message: 'Sidebar block updated' });
  } catch (error) {
    console.error('PUT /api/admin/sidebar/:id error:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
}

async function deleteAdminSidebarBlockById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Block not found' });
    const block = await SidebarBlock.findByIdAndDelete(req.params.id);
    if (!block) return res.status(404).json({ error: 'Block not found' });
    res.json({ success: true, message: 'Sidebar block deleted' });
  } catch (error) {
    console.error('DELETE /api/admin/sidebar/:id error:', error);
    res.status(500).json({ error: 'Failed to delete block' });
  }
}

module.exports = {
  listPublicSidebarBlocks,
  listAdminSidebarBlocks,
  createAdminSidebarBlock,
  getAdminSidebarBlockById,
  updateAdminSidebarBlockById,
  deleteAdminSidebarBlockById,
};
