const mongoose = require('mongoose');

const portfolioItemSchema = new mongoose.Schema({
  id: { type: Number },
  category: {
    type: String,
    required: true,
    enum: ['socialMediaItems', 'thumbnailItems', 'posterItems', 'printMediaItems', 'aiDesignItems']
  },
  title: { type: String, required: true },
  image: { type: String, required: true },
  author: { type: String, default: 'Aryan Sonkar' },
  sort_order: { type: Number, default: 0 }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// Idempotent upsert index (category + title)
portfolioItemSchema.index({ category: 1, title: 1 }, { unique: true });

module.exports = mongoose.model('PortfolioItem', portfolioItemSchema);
