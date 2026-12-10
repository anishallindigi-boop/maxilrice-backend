'use strict';

const { connectToDatabase } = require('../db');
const { Blog, BlogCategory } = require('../models');
const { slugify, toArray, pagination, isValidId, plain } = require('../utils');

function withFallbackCategory(blog, fallbackName, fallbackSlug) {
  if (!blog) return blog;
  if (!blog.category) blog.category = { name: fallbackName, slug: fallbackSlug };
  return blog;
}

function blogPayload(data, { creating = false } = {}) {
  const payload = { ...data };
  if (payload.title) payload.slug = slugify(payload.title);
  else if (creating && payload.slug) payload.slug = slugify(payload.slug);

  payload.tags = toArray(payload.tags);
  payload.keywords = toArray(payload.keywords);
  payload.images = toArray(payload.images);

  if (typeof payload.content === 'string') {
    payload.readTime = Math.max(1, Math.ceil(payload.content.split(/\s+/).filter(Boolean).length / 200));
  }
  if (!payload.featuredImage && payload.images.length) payload.featuredImage = payload.images[0];
  return payload;
}

async function listPublicBlogs(req, res) {
  try {
    await connectToDatabase();
    const { page, limit, skip, build } = pagination(req.query, 10);
    const { search = '', category = '', tag = '' } = req.query;

    const query = { isPublished: true };
    if (search) {
      const rx = { $regex: String(search), $options: 'i' };
      query.$or = [{ title: rx }, { content: rx }, { excerpt: rx }];
    }
    if (category) query.category = category;
    if (tag) query.tags = { $in: [tag] };

    const blogs = await Blog.find(query)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    const total = await Blog.countDocuments(query);

    res.json({
      success: true,
      blogs: plain(blogs).map((b) => withFallbackCategory(b, 'Uncategorized', 'uncategorized')),
      pagination: build(total),
    });
  } catch (error) {
    console.error('GET /api/blogs error:', error);
    res.status(500).json({ error: 'Failed to fetch blogs', details: error.message });
  }
}

async function getBlogBySlug(req, res) {
  try {
    await connectToDatabase();
    const blog = await Blog.findOne({ slug: req.params.slug, isPublished: true })
      .populate('category', 'name slug')
      .lean();
    if (!blog) return res.status(404).json({ error: 'Blog not found' });

    await Blog.findByIdAndUpdate(blog._id, { $inc: { views: 1 } });
    res.json({ success: true, blog: plain(withFallbackCategory(blog, 'Uncategorized', 'uncategorized')) });
  } catch (error) {
    console.error('GET /api/blogs/:slug error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function listAdminBlogs(req, res) {
  try {
    await connectToDatabase();
    const { page, limit, skip, build } = pagination(req.query, 10);
    const { search = '', category = '', published } = req.query;

    const query = {};
    if (search) {
      const rx = { $regex: String(search), $options: 'i' };
      query.$or = [{ title: rx }, { content: rx }];
    }
    if (category) query.category = category;
    if (published !== undefined) query.isPublished = published === 'true';

    const blogs = await Blog.find(query)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    const total = await Blog.countDocuments(query);

    res.json({
      success: true,
      blogs: plain(blogs).map((b) => withFallbackCategory(b, 'Deleted Category', 'deleted')),
      pagination: build(total),
    });
  } catch (error) {
    console.error('GET /api/admin/blogs error:', error);
    res.status(500).json({ error: 'Failed to fetch blogs', details: error.message });
  }
}

async function createAdminBlog(req, res) {
  try {
    await connectToDatabase();
    const data = blogPayload(req.body || {}, { creating: true });

    for (const field of ['title', 'excerpt', 'content']) {
      if (!data[field]) return res.status(400).json({ error: `${field} is required` });
    }
    if (!data.category || !isValidId(data.category)) {
      return res.status(400).json({ error: 'Invalid or missing category ID' });
    }
    if (!(await BlogCategory.findById(data.category))) {
      return res.status(400).json({ error: 'Category not found' });
    }
    if (!data.featuredImage) data.featuredImage = '';
    if (!data.author) data.author = 'Admin';

    const blog = await Blog.create(data);
    await blog.populate('category', 'name slug');
    res.status(201).json({ success: true, blog: plain(blog), message: 'Blog created successfully' });
  } catch (error) {
    console.error('POST /api/admin/blogs error:', error);
    if (error.code === 11000) return res.status(400).json({ error: 'A blog with this slug already exists' });
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: 'Validation failed', details: Object.values(error.errors).map((e) => e.message) });
    }
    res.status(500).json({ error: error.message || 'Failed to create blog' });
  }
}

async function getAdminBlogById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Blog not found' });
    const blog = await Blog.findById(req.params.id).populate('category').lean();
    if (!blog) return res.status(404).json({ error: 'Blog not found' });
    res.json({ success: true, blog: plain(blog) });
  } catch (error) {
    console.error('GET /api/admin/blogs/:id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function updateAdminBlogById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Blog not found' });
    const data = blogPayload(req.body || {});
    delete data.slug;
    if (data.category && !isValidId(data.category)) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }

    const blog = await Blog.findByIdAndUpdate(req.params.id, data, {
      returnDocument: 'after', runValidators: true,
    }).populate('category');

    if (!blog) return res.status(404).json({ error: 'Blog not found' });
    res.json({ success: true, blog: plain(blog), message: 'Blog updated successfully' });
  } catch (error) {
    console.error('PUT /api/admin/blogs/:id error:', error);
    if (error.code === 11000) return res.status(400).json({ error: 'A blog with this slug already exists' });
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function deleteAdminBlogById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Blog not found' });
    const blog = await Blog.findByIdAndDelete(req.params.id);
    if (!blog) return res.status(404).json({ error: 'Blog not found' });
    res.json({ success: true, message: 'Blog deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/admin/blogs/:id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function listAdminBlogCategories(_req, res) {
  try {
    await connectToDatabase();
    const categories = await BlogCategory.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, categories: plain(categories) });
  } catch (error) {
    console.error('GET /api/admin/blog-categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
}

async function createAdminBlogCategory(req, res) {
  try {
    await connectToDatabase();
    const category = await BlogCategory.create(req.body || {});
    res.status(201).json({ success: true, category: plain(category), message: 'Blog category created successfully' });
  } catch (error) {
    console.error('POST /api/admin/blog-categories error:', error);
    if (error.code === 11000) return res.status(400).json({ error: 'Category already exists' });
    res.status(500).json({ error: error.message || 'Failed to create category' });
  }
}

async function getAdminBlogCategoryById(req, res) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
    await connectToDatabase();
    const category = await BlogCategory.findById(req.params.id).lean();
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json({ success: true, category: plain(category) });
  } catch (error) {
    console.error('GET /api/admin/blog-categories/:id error:', error);
    res.status(500).json({ error: 'Failed to fetch category' });
  }
}

async function updateAdminBlogCategoryById(req, res) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
    await connectToDatabase();
    const data = { ...(req.body || {}) };
    if (data.name) data.slug = slugify(data.name);
    const category = await BlogCategory.findByIdAndUpdate(req.params.id, data, { returnDocument: 'after', runValidators: true }).lean();
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json({ success: true, category: plain(category), message: 'Category updated successfully' });
  } catch (error) {
    console.error('PUT /api/admin/blog-categories/:id error:', error);
    res.status(500).json({ error: error.message || 'Update failed' });
  }
}

async function deleteAdminBlogCategoryById(req, res) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
    await connectToDatabase();
    const category = await BlogCategory.findByIdAndDelete(req.params.id);
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/admin/blog-categories/:id error:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
}

module.exports = {
  listPublicBlogs,
  getBlogBySlug,
  listAdminBlogs,
  createAdminBlog,
  getAdminBlogById,
  updateAdminBlogById,
  deleteAdminBlogById,
  listAdminBlogCategories,
  createAdminBlogCategory,
  getAdminBlogCategoryById,
  updateAdminBlogCategoryById,
  deleteAdminBlogCategoryById,
};
