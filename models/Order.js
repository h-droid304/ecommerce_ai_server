import mongoose from 'mongoose';

/**
 * Order Item Schema (Embedded Document)
 * Represents an item within an order
 */
const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  image: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity cannot be less than 1'],
  },
});

/**
 * Shipping Address Schema (Embedded Document)
 */
const shippingAddressSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
  },
  address: {
    type: String,
    required: true,
  },
  city: {
    type: String,
    required: true,
  },
  pincode: {
    type: String,
    required: true,
  },
});

/**
 * Payment Info Schema (Embedded Document)
 */
const paymentInfoSchema = new mongoose.Schema({
  method: {
    type: String,
    required: true,
    enum: ['card', 'cod', 'upi', 'wallet'],
    default: 'card',
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending',
  },
  paidAt: {
    type: Date,
  },
});

/**
 * Order Schema Definition
 * Represents an order in the e-commerce system
 */
const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    orderItems: [orderItemSchema],
    shippingAddress: shippingAddressSchema,
    paymentInfo: paymentInfoSchema,
    itemsPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    shippingPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    taxPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    totalPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },
    orderStatus: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    deliveredAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Pre-save middleware to calculate totals
 */
orderSchema.pre('save', async function (next) {
  if (this.isModified('orderItems')) {
    this.itemsPrice = this.orderItems.reduce(
      (acc, item) => acc + item.price * item.quantity,
      0
    );
    this.totalPrice = this.itemsPrice + this.shippingPrice + this.taxPrice;
  }
  next();
});

/**
 * Static method to get orders by user
 * @param {string} userId - User ID
 * @returns {Promise<Array>} - Array of orders
 */
orderSchema.statics.findByUser = async function (userId) {
  return this.find({ user: userId })
    .populate('orderItems.product', 'name image')
    .sort({ createdAt: -1 });
};

const Order = mongoose.model('Order', orderSchema);

export default Order;
