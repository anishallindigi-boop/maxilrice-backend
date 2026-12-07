'use strict';

const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema(
  {
    filename: String,
    url: String,
    mimetype: String,
    size: Number,
  },
  { timestamps: true }
);

const Media = mongoose.models.Media || mongoose.model('Media', mediaSchema);

module.exports = Media;
module.exports.MediaModel = Media;
module.exports.default = Media;
module.exports.mediaSchema = mediaSchema;
module.exports.defaultMediaSchema = mediaSchema;
