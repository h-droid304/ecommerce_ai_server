import express from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderPayment,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateOrder, validateId, validatePagination } from '../middleware/validator.js';

const router = express.Router();

// ==================== USER ROUTES ====================

/**
 * @route   POST /api/orders
 * @desc    Create a new order
 * @access  Private
 */
router.post('/', authenticate, validateOrder, createOrder);

/**
 * @route   GET /api/orders/my-orders
 * @desc    Get all orders for logged-in user
 * @access  Private
 */
router.get('/my-orders', authenticate, validatePagination, getMyOrders);

/**
 * @route   GET /api/orders/:id
 * @desc    Get order by ID
 * @access  Private
 */
router.get('/:id', authenticate, validateId, getOrderById);

/**
 * @route   PUT /api/orders/:id/pay
 * @desc    Update order payment status
 * @access  Private
 */
router.put('/:id/pay', authenticate, validateId, updateOrderPayment);

/**
 * @route   PUT /api/orders/:id/cancel
 * @desc    Cancel an order
 * @access  Private
 */
router.put('/:id/cancel', authenticate, validateId, cancelOrder);

// ==================== ADMIN ROUTES ====================

/**
 * @route   GET /api/orders/admin/all
 * @desc    Get all orders (Admin only)
 * @access  Private/Admin
 */
router.get('/admin/all', authenticate, authorize('admin'), getAllOrders);

/**
 * @route   PUT /api/orders/admin/:id/status
 * @desc    Update order status (Admin only)
 * @access  Private/Admin
 */
router.put('/admin/:id/status', authenticate, authorize('admin'), validateId, updateOrderStatus);

export default router;
