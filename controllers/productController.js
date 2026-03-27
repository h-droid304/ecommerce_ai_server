import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * @desc    Get all products
 * @route   GET /api/products
 * @access  Public
 */
export const getProducts = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    category,
    search,
    minPrice,
    maxPrice,
    sort = '-createdAt',
  } = req.query;

  // Build query
  const queryObj = { isActive: true };

  // Category filter
  if (category && category !== 'All') {
    queryObj.category = category;
  }

  // Price range filter
  if (minPrice || maxPrice) {
    queryObj.price = {};
    if (minPrice) queryObj.price.$gte = Number(minPrice);
    if (maxPrice) queryObj.price.$lte = Number(maxPrice);
  }

  // Search filter
  if (search) {
    queryObj.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  // Pagination
  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  // Execute query
  const [products, total] = await Promise.all([
    Product.find(queryObj)
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(queryObj),
  ]);

  // Calculate pagination info
  const totalPages = Math.ceil(total / limitNum);

  new ApiResponse(200, {
    products,
    pagination: {
      currentPage: pageNum,
      totalPages,
      totalItems: total,
      itemsPerPage: limitNum,
      hasNextPage: pageNum < totalPages,
      hasPrevPage: pageNum > 1,
    },
  }, 'Products retrieved successfully').send(res);
});

/**
 * @desc    Get single product by ID
 * @route   GET /api/products/:id
 * @access  Public
 */
export const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await Product.findOne({ _id: id, isActive: true });

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  new ApiResponse(200, { product }, 'Product retrieved successfully').send(res);
});

/**
 * @desc    Create a new product
 * @route   POST /api/products
 * @access  Private/Admin
 */
export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    price,
    category,
    image,
    rating,
    countInStock,
  } = req.body;

  const product = await Product.create({
    name,
    description,
    price,
    category,
    image,
    rating: rating || 0,
    countInStock: countInStock || 0,
  });

  new ApiResponse(201, { product }, 'Product created successfully').send(res);
});

/**
 * @desc    Update a product
 * @route   PUT /api/products/:id
 * @access  Private/Admin
 */
export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;

  // Remove fields that shouldn't be updated directly
  delete updateData._id;
  delete updateData.createdAt;

  const product = await Product.findByIdAndUpdate(
    id,
    updateData,
    { new: true, runValidators: true }
  );

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  new ApiResponse(200, { product }, 'Product updated successfully').send(res);
});

/**
 * @desc    Delete a product (soft delete)
 * @route   DELETE /api/products/:id
 * @access  Private/Admin
 */
export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await Product.findByIdAndUpdate(
    id,
    { isActive: false },
    { new: true }
  );

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  new ApiResponse(200, null, 'Product deleted successfully').send(res);
});

/**
 * @desc    Get products by category
 * @route   GET /api/products/category/:category
 * @access  Public
 */
export const getProductsByCategory = asyncHandler(async (req, res) => {
  const { category } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find({ category, isActive: true })
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments({ category, isActive: true }),
  ]);

  const totalPages = Math.ceil(total / limitNum);

  new ApiResponse(200, {
    products,
    pagination: {
      currentPage: pageNum,
      totalPages,
      totalItems: total,
      itemsPerPage: limitNum,
    },
  }, 'Products retrieved successfully').send(res);
});

/**
 * @desc    Get featured products
 * @route   GET /api/products/featured
 * @access  Public
 */
export const getFeaturedProducts = asyncHandler(async (req, res) => {
  const { limit = 6 } = req.query;
  const limitNum = Math.min(20, Math.max(1, Number(limit)));

  const products = await Product.find({ isActive: true })
    .sort('-rating -createdAt')
    .limit(limitNum);

  new ApiResponse(200, { products }, 'Featured products retrieved').send(res);
});

/**
 * @desc    Seed initial products (for development)
 * @route   POST /api/products/seed
 * @access  Private/Admin
 */
export const seedProducts = asyncHandler(async (req, res) => {
  const sampleProducts = [
    {
      name: 'AeroKnit Runner',
      description: 'High-performance running shoes with breathable mesh design',
      price: 89,
      category: 'Footwear',
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
      rating: 4.8,
      countInStock: 50,
    },
    {
      name: 'Nova Smartwatch',
      description: 'Advanced fitness tracking with heart rate monitor and GPS',
      price: 199,
      category: 'Tech',
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      rating: 4.7,
      countInStock: 30,
    },
    {
      name: 'Sculpt Desk Lamp',
      description: 'Modern LED desk lamp with adjustable brightness and color temperature',
      price: 59,
      category: 'Home',
      image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80',
      rating: 4.6,
      countInStock: 25,
    },
    {
      name: 'Urban Utility Bag',
      description: 'Versatile everyday bag with multiple compartments',
      price: 72,
      category: 'Accessories',
      image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80',
      rating: 4.9,
      countInStock: 40,
    },
    {
      name: 'Pulse Gaming Headset',
      description: 'Immersive gaming audio with noise-canceling microphone',
      price: 129,
      category: 'Tech',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      rating: 4.8,
      countInStock: 35,
    },
    {
      name: 'Clay Pour Mug Set',
      description: 'Handcrafted ceramic mugs, set of 4',
      price: 44,
      category: 'Home',
      image: 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80',
      rating: 4.5,
      countInStock: 20,
    },
  ];

  // Clear existing products and insert new ones
  await Product.deleteMany({});
  const products = await Product.insertMany(sampleProducts);

  new ApiResponse(201, {
    count: products.length,
    products,
  }, 'Products seeded successfully').send(res);
});
