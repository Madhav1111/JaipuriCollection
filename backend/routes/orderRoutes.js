const express = require("express");
const router = express.Router();

const {
  createRazorpayOrder,
  verifyRazorpayPayment,
  createCodOrder,
  getOrderById,
} = require("../controllers/orderController");

router.post("/create-razorpay-order", createRazorpayOrder);
router.post("/verify-payment", verifyRazorpayPayment);
router.post("/cod", createCodOrder);

// Get order details
router.get("/:orderId", getOrderById);

module.exports = router;