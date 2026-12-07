'use strict';

const { connectToDatabase } = require('../db');
const { Enquiry } = require('../models');
const { sendEnquiryEmail, sendEnquiryReplyEmail } = require('../email');
const { pagination, isValidId, plain } = require('../utils');

async function submitEnquiry(req, res) {
  try {
    const { name, email, phone, company, subject, message, productId, productName } = req.body || {};
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'Name, email, subject, and message are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    await connectToDatabase();
    const enquiry = await Enquiry.create({
      name,
      email,
      phone: phone || '',
      company: company || '',
      subject,
      message,
      productId: isValidId(productId) ? productId : null,
      productName: productName || null,
      status: 'new',
    });

    const result = await sendEnquiryEmail({ name, email, phone, company, subject, message, productName });
    if (!result.success) console.error('Enquiry email failed:', result.error);

    res.status(201).json({
      success: true,
      message: 'Enquiry submitted successfully. We will contact you soon.',
      enquiry: { id: enquiry._id.toString(), name: enquiry.name, subject: enquiry.subject },
    });
  } catch (error) {
    console.error('POST /api/enquiries error:', error);
    res.status(500).json({ error: 'Failed to submit enquiry' });
  }
}

async function listAdminEnquiries(req, res) {
  try {
    await connectToDatabase();
    const { page, limit, skip, build } = pagination(req.query, 20);
    const { status = '', search = '' } = req.query;

    const query = {};
    if (status) query.status = status;
    if (search) {
      const rx = { $regex: String(search), $options: 'i' };
      query.$or = [{ name: rx }, { email: rx }, { subject: rx }, { company: rx }];
    }

    const [enquiries, total] = await Promise.all([
      Enquiry.find(query)
        .populate('productId', 'name slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Enquiry.countDocuments(query),
    ]);

    res.json({ success: true, enquiries: plain(enquiries), pagination: build(total) });
  } catch (error) {
    console.error('GET /api/enquiries error:', error);
    res.status(500).json({ error: 'Failed to fetch enquiries' });
  }
}

async function getAdminEnquiryById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Enquiry not found' });
    const enquiry = await Enquiry.findById(req.params.id).populate('productId', 'name slug').lean();
    if (!enquiry) return res.status(404).json({ error: 'Enquiry not found' });
    res.json({ success: true, enquiry: plain(enquiry) });
  } catch (error) {
    console.error('GET /api/enquiries/:id error:', error);
    res.status(500).json({ error: 'Failed to fetch enquiry' });
  }
}

async function updateAdminEnquiryById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Enquiry not found' });
    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) return res.status(404).json({ error: 'Enquiry not found' });

    const { status, adminNotes, adminReply } = req.body || {};
    if (status) enquiry.status = status;
    if (adminNotes) enquiry.adminNotes = adminNotes;
    await enquiry.save();

    if (adminReply && String(adminReply).trim()) {
      const result = await sendEnquiryReplyEmail({
        name: enquiry.name,
        email: enquiry.email,
        subject: enquiry.subject,
        message: enquiry.message,
        adminReply,
      });
      if (result.success && ['new', 'in_progress'].includes(enquiry.status)) {
        enquiry.status = 'replied';
        await enquiry.save();
      } else if (!result.success) {
        console.error('Reply email failed:', result.error);
      }
    }

    res.json({ success: true, message: 'Enquiry updated successfully', enquiry: plain(enquiry) });
  } catch (error) {
    console.error('PUT /api/enquiries/:id error:', error);
    res.status(500).json({ error: 'Failed to update enquiry' });
  }
}

async function deleteAdminEnquiryById(req, res) {
  try {
    await connectToDatabase();
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Enquiry not found' });
    const enquiry = await Enquiry.findByIdAndDelete(req.params.id);
    if (!enquiry) return res.status(404).json({ error: 'Enquiry not found' });
    res.json({ success: true, message: 'Enquiry deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/enquiries/:id error:', error);
    res.status(500).json({ error: 'Failed to delete enquiry' });
  }
}

module.exports = {
  submitEnquiry,
  listAdminEnquiries,
  getAdminEnquiryById,
  updateAdminEnquiryById,
  deleteAdminEnquiryById,
};
