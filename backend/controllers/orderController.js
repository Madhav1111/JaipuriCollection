const Razorpay = require("razorpay");
const crypto = require("crypto");
const generateOrderAccessToken = () => {
  const token = crypto.randomBytes(32).toString("hex");

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  return { token, tokenHash };
};

const Product = require("../models/Product");
const Order = require("../models/Order");
const sendWhatsAppNotification = require("../utils/whatsapp");

// Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
  
});

// Validate delivery address
const validateAddress = (address) => {
  return (
    address &&
    address.fullName?.trim() &&
    address.phone?.trim() &&
    address.pincode?.trim() &&
    address.address?.trim() &&
    address.city?.trim() &&
    address.state?.trim()
  );
};

// Calculate prices using MongoDB product records
const getOrderItems = async (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Your cart is empty.");
  }

  const orderItems = [];
  let subtotal = 0;

  for (const item of items) {
    const productId = item.productId || item.id || item._id;
    const quantity = Number(item.quantity);

    if (
      !productId ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 20
    ) {
      throw new Error("Invalid product or quantity.");
    }

    const product = await Product.findById(productId);

    if (!product || !product.active) {
      throw new Error("A product in your cart is unavailable.");
    }

    const price = Number(product.price);

    if (!Number.isFinite(price) || price <= 0) {
      throw new Error("Invalid product price.");
    }

    const itemTotal = price * quantity;
    subtotal += itemTotal;

    orderItems.push({
      productId: product._id,
      name: product.name,
      price,
      quantity,
      selectedSize: item.selectedSize || "",
      image: product.images?.[0] || "",
    });
  }

  return { orderItems, subtotal };
};

// Create Razorpay order
const createRazorpayOrder = async (req, res) => {
  try {
    const { items, deliveryAddress } = req.body;

    if (!validateAddress(deliveryAddress)) {
      return res.status(400).json({
        message: "Please provide a complete delivery address.",
      });
    }

    const { orderItems, subtotal } = await getOrderItems(items);
    const { token, tokenHash } = generateOrderAccessToken();

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(subtotal * 100),
      currency: "INR",
      receipt: `jc_${Date.now()}`,
    });

    const order = await Order.create({
      razorpayOrderId: razorpayOrder.id,
      paymentMethod: "upi",
      paymentStatus: "created",
      items: orderItems,
      deliveryAddress,
      subtotal,
      orderAccessTokenHash: tokenHash,
    });

    return res.status(201).json({
      message: "Payment order created successfully.",
      orderId: order._id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      orderAccessToken: token,
    });
  } catch (error) {
    console.error("Create Razorpay order error:", error);

    return res.status(500).json({
      message: error.message || "Unable to create payment order.",
    });
  }
};

// Verify Razorpay payment
const verifyRazorpayPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        message: "Payment verification details are missing.",
      });
    }

    const order = await Order.findOne({
      razorpayOrderId: razorpay_order_id,
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    if (order.paymentStatus === "paid") {
      if (order.razorpayPaymentId !== razorpay_payment_id) {
        return res.status(400).json({
          message: "Payment does not match this order.",
        });
      }

      return res.json({
        message: "Payment already verified.",
        orderId: order._id,
      });
    }

    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const signatureBuffer = Buffer.from(generatedSignature);
    const receivedBuffer = Buffer.from(razorpay_signature);

    const signatureIsValid =
      signatureBuffer.length === receivedBuffer.length &&
      crypto.timingSafeEqual(signatureBuffer, receivedBuffer);

    if (!signatureIsValid) {
      return res.status(400).json({
        message: "Invalid payment signature.",
      });
    }

    // Fetch actual payment details from Razorpay
    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    const expectedAmount = Math.round(order.subtotal * 100);

    if (
      payment.order_id !== razorpay_order_id ||
      payment.amount !== expectedAmount ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return res.status(400).json({
        message: "Payment details could not be verified.",
      });
    }

    order.razorpayPaymentId = razorpay_payment_id;
    order.paymentStatus = "paid";

    await order.save();
    await sendWhatsAppNotification(order);

    return res.json({
      message: "Payment verified successfully.",
      orderId: order._id,
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return res.status(500).json({
      message: "Payment verification failed.",
    });
  }
};

// Create Cash on Delivery order
const createCodOrder = async (req, res) => {
  try {
    const { items, deliveryAddress } = req.body;

    if (!validateAddress(deliveryAddress)) {
      return res.status(400).json({
        message: "Please provide a complete delivery address.",
      });
    }

    const { orderItems, subtotal } = await getOrderItems(items);
    const { token, tokenHash } = generateOrderAccessToken();

    const order = await Order.create({
      paymentMethod: "cod",
      paymentStatus: "cod",
      items: orderItems,
      deliveryAddress,
      subtotal,
      orderAccessTokenHash: tokenHash,
    });

    await sendWhatsAppNotification(order);
    return res.status(201).json({
      message: "Cash on Delivery order placed successfully.",
      orderId: order._id,
      subtotal: order.subtotal,
      orderAccessToken: token,
    });
  } catch (error) {
    console.error("COD order error:", error);

    return res.status(500).json({
      message: error.message || "Unable to place your order.",
    });
  }
};

// Get order details by ID
const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!orderId || !/^[0-9a-fA-F]{24}$/.test(orderId)) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Order access token required.",
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        message: "Invalid access token.",
      });
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const order = await Order.findOne({
      _id: orderId,
      orderAccessTokenHash: tokenHash,
    }).select("-__v -orderAccessTokenHash");

    if (!order) {
      return res.status(404).json({
        message: "Order not found or access denied.",
      });
    }

    return res.status(200).json({
      order,
    });
  } catch (error) {
    console.error("Get order error:", error);

    return res.status(500).json({
      message: "Unable to retrieve order details.",
    });
  }
};

module.exports = {
  createRazorpayOrder,
  verifyRazorpayPayment,
  createCodOrder,
  getOrderById,
};
