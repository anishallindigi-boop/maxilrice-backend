'use strict';

const mongoose = require('mongoose');

const sidebarLinkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, default: '' },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    children: { type: [Object], default: [] },
  },
  { _id: false }
);

const sidebarBlockSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductCategory', default: null },
    links: { type: [sidebarLinkSchema], default: [] },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const SidebarBlock =
  mongoose.models.SidebarBlock || mongoose.model('SidebarBlock', sidebarBlockSchema);

module.exports = SidebarBlock;
module.exports.SidebarBlockModel = SidebarBlock;
module.exports.default = SidebarBlock;
module.exports.sidebarLinkSchema = sidebarLinkSchema;
module.exports.sidebarBlockSchema = sidebarBlockSchema;
module.exports.defaultSidebarBlockSchema = sidebarBlockSchema;
