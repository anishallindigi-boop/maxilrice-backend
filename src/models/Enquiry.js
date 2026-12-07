'use strict';

const mongoose = require('mongoose');

const enquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    company: { type: String, trim: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: { type: String, trim: true },
    status: { type: String, enum: ['new', 'in_progress', 'replied', 'closed'], default: 'new' },
    adminNotes: { type: String },
  },
  { timestamps: true }
);

const Enquiry = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);

module.exports = Enquiry;
module.exports.EnquiryModel = Enquiry;
module.exports.default = Enquiry;
module.exports.enquirySchema = enquirySchema;
module.exports.defaultEnquirySchema = enquirySchema;
