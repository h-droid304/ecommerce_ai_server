import mongoose from 'mongoose';

/**
 * Product Schema Definition
 * Represents a product in the e-commerce system
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [100, 'Product name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['Tech', 'Home', 'Footwear', 'Accessories', 'Clothing', 'Electronics', 'Other'],
      default: 'Other',
    },
    image: {
      type: String,
      required: [true, 'Product image is required'],
    },
    rating: {
      type: Number,
      min: [0, 'Rating cannot be less than 0'],
      max: [5, 'Rating cannot exceed 5'],
      default: 0,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    countInStock: {
      type: Number,
      required: [true, 'Stock count is required'],
      min: [0, 'Stock count cannot be negative'],
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Index for search functionality
 */
productSchema.index({ name: 'text', description: 'text', category: 'text' });

/**
 * Static method to get products by category
 * @param {string} category - Category name
 * @returns {Promise<Array>} - Array of products
 */
productSchema.statics.findByCategory = async function (category) {
  return this.find({ category, isActive: true });
};

/**
 * Static method to search products
 * @param {string} query - Search query
 * @returns {Promise<Array>} - Array of matching products
 */
productSchema.statics.search = async function (query) {
  return this.find(
    { $text: { $search: query }, isActive: true },
    { score: { $meta: 'textScore' } }
  ).sort({ score: { $meta: 'textScore' } });
};

const Product = mongoose.model('Product', productSchema);

export default Product;
