import express from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductsByCategory,
  getFeaturedProducts,
  seedProducts,
} from '../controllers/productController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateProduct, validateId, validatePagination } from '../middleware/validator.js';

const router = express.Router();

/**
 * @route   GET /api/products
 * @desc    Get all products with filtering, sorting, and pagination
 * @access  Public
 * @query   page, limit, category, search, minPrice, maxPrice, sort
 */
router.get('/', validatePagination, getProducts);

/**
 * @route   GET /api/products/featured
 * @desc    Get featured products (highest rated)
 * @access  Public
 * @query   limit
 */
router.get('/featured', getFeaturedProducts);

/**
 * @route   GET /api/products/category/:category
 * @desc    Get products by category
 * @access  Public
 */
router.get('/category/:category', getProductsByCategory);

/**
 * @route   POST /api/products/seed
 * @desc    Seed sample products (Development only)
 * @access  Private/Admin
 */
router.post('/seed', authenticate, authorize('admin'), seedProducts);

/**
 * @route   GET /api/products/:id
 * @desc    Get single product by ID
 * @access  Public
 */
router.get('/:id', validateId, getProductById);

/**
 * @route   POST /api/products
 * @desc    Create a new product
 * @access  Private/Admin
 */
router.post('/', authenticate, authorize('admin'), validateProduct, createProduct);

/**
 * @route   PUT /api/products/:id
 * @desc    Update a product
 * @access  Private/Admin
 */
router.put('/:id', authenticate, authorize('admin'), validateId, updateProduct);

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete a product (soft delete)
 * @access  Private/Admin
 */
router.delete('/:id', authenticate, authorize('admin'), validateId, deleteProduct);

export default router;
