import Order from '../models/Order.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * @desc    Create a new order
 * @route   POST /api/orders
 * @access  Private
 */
export const createOrder = asyncHandler(async (req, res) => {
  const {
    orderItems,
    shippingAddress,
    paymentMethod = 'card',
  } = req.body;

  if (!orderItems || orderItems.length === 0) {
    throw new ApiError(400, 'No order items provided');
  }

  // Validate products and calculate prices
  let itemsPrice = 0;
  const validatedItems = [];

  for (const item of orderItems) {
    const product = await Product.findById(item.product);

    if (!product) {
      throw new ApiError(404, `Product not found: ${item.product}`);
    }

    if (!product.isActive) {
      throw new ApiError(400, `Product is no longer available: ${product.name}`);
    }

    if (product.countInStock < item.quantity) {
      throw new ApiError(
        400,
        `Insufficient stock for ${product.name}. Available: ${product.countInStock}`
      );
    }

    // Add to validated items with current price
    validatedItems.push({
      product: product._id,
      name: product.name,
      image: product.image,
      price: product.price,
      quantity: item.quantity,
    });

    itemsPrice += product.price * item.quantity;

    // Update stock
    product.countInStock -= item.quantity;
    await product.save();
  }

  // Calculate totals
  const shippingPrice = itemsPrice > 100 ? 0 : 12;
  const taxPrice = Number((itemsPrice * 0.08).toFixed(2)); // 8% tax
  const totalPrice = Number((itemsPrice + shippingPrice + taxPrice).toFixed(2));

  // Create order
  const order = await Order.create({
    user: req.user._id,
    orderItems: validatedItems,
    shippingAddress,
    paymentInfo: {
      method: paymentMethod,
      status: 'pending',
    },
    itemsPrice,
    shippingPrice,
    taxPrice,
    totalPrice,
  });

  // Populate order with product details
  const populatedOrder = await Order.findById(order._id).populate(
    'orderItems.product',
    'name image'
  );

  new ApiResponse(201, { order: populatedOrder }, 'Order created successfully').send(res);
});

/**
 * @desc    Get all orders for logged-in user
 * @route   GET /api/orders/my-orders
 * @access  Private
 */
export const getMyOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id })
      .populate('orderItems.product', 'name image')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Order.countDocuments({ user: req.user._id }),
  ]);

  const totalPages = Math.ceil(total / limitNum);

  new ApiResponse(200, {
    orders,
    pagination: {
      currentPage: pageNum,
      totalPages,
      totalItems: total,
      itemsPerPage: limitNum,
    },
  }, 'Orders retrieved successfully').send(res);
});

/**
 * @desc    Get order by ID
 * @route   GET /api/orders/:id
 * @access  Private
 */
export const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const order = await Order.findOne({
    _id: id,
    user: req.user._id,
  }).populate('orderItems.product', 'name image');

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  new ApiResponse(200, { order }, 'Order retrieved successfully').send(res);
});

/**
 * @desc    Update order payment status
 * @route   PUT /api/orders/:id/pay
 * @access  Private
 */
export const updateOrderPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const order = await Order.findOne({
    _id: id,
    user: req.user._id,
  });

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.paymentInfo.status === 'completed') {
    throw new ApiError(400, 'Order is already paid');
  }

  order.paymentInfo.status = status || 'completed';
  order.paymentInfo.paidAt = new Date();

  // Update order status if payment is completed
  if (status === 'completed') {
    order.orderStatus = 'processing';
  }

  await order.save();

  new ApiResponse(200, { order }, 'Payment status updated').send(res);
});

/**
 * @desc    Cancel order
 * @route   PUT /api/orders/:id/cancel
 * @access  Private
 */
export const cancelOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const order = await Order.findOne({
    _id: id,
    user: req.user._id,
  });

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  // Can only cancel pending or processing orders
  if (!['pending', 'processing'].includes(order.orderStatus)) {
    throw new ApiError(
      400,
      `Cannot cancel order with status: ${order.orderStatus}`
    );
  }

  // Restore stock
  for (const item of order.orderItems) {
    const product = await Product.findById(item.product);
    if (product) {
      product.countInStock += item.quantity;
      await product.save();
    }
  }

  order.orderStatus = 'cancelled';
  await order.save();

  new ApiResponse(200, { order }, 'Order cancelled successfully').send(res);
});

// ==================== ADMIN CONTROLLERS ====================

/**
 * @desc    Get all orders (Admin)
 * @route   GET /api/orders/admin/all
 * @access  Private/Admin
 */
export const getAllOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;

  const queryObj = {};
  if (status) queryObj.orderStatus = status;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(queryObj)
      .populate('user', 'name email')
      .populate('orderItems.product', 'name image')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Order.countDocuments(queryObj),
  ]);

  // Calculate total sales
  const totalSales = await Order.aggregate([
    { $match: { 'paymentInfo.status': 'completed' } },
    { $group: { _id: null, total: { $sum: '$totalPrice' } } },
  ]);

  const totalPages = Math.ceil(total / limitNum);

  new ApiResponse(200, {
    orders,
    totalSales: totalSales[0]?.total || 0,
    pagination: {
      currentPage: pageNum,
      totalPages,
      totalItems: total,
      itemsPerPage: limitNum,
    },
  }, 'All orders retrieved successfully').send(res);
});

/**
 * @desc    Update order status (Admin)
 * @route   PUT /api/orders/admin/:id/status
 * @access  Private/Admin
 */
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { orderStatus } = req.body;

  const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(orderStatus)) {
    throw new ApiError(400, 'Invalid order status');
  }

  const order = await Order.findById(id);

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  order.orderStatus = orderStatus;

  if (orderStatus === 'delivered') {
    order.deliveredAt = new Date();
  }

  await order.save();

  new ApiResponse(200, { order }, 'Order status updated').send(res);
});
