const express = require("express");
const router = express.Router();

const {
  createRazorpayOrder,
  verifyRazorpayPayment,
  createCodOrder,
} = require("../controllers/orderController");

router.post("/create-razorpay-order", createRazorpayOrder);
router.post("/verify-payment", verifyRazorpayPayment);
router.post("/cod", createCodOrder);

module.exports = router;