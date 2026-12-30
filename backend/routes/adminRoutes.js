const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

const protectAdmin = require("../middleware/authMiddleware");

const {
  getPendingReviews,
  getPublishedReviews,
  approveReview,
  deleteReview,
} = require("../controllers/reviewController");

const {
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
} = require("../controllers/adminOrderController");

const router = express.Router();

// ==========================================
// ADMIN LOGIN
// ==========================================

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password required",
      });
    }

    const admin = await Admin.findOne({ email });

    if (!admin) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    const token = jwt.sign(
      {
        id: admin._id,
        email: admin.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    res.status(200).json({
      message: "Login successful",
      token,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Server error",
    });
  }
});

// ==========================================
// ADMIN REVIEW MANAGEMENT
// ==========================================

// Get all pending reviews
router.get("/reviews", protectAdmin, getPendingReviews);

// Get all published reviews
router.get("/reviews/published", protectAdmin, getPublishedReviews);

// Approve a review
router.patch("/reviews/:reviewId/approve", protectAdmin, approveReview);

// Delete a review
router.delete("/reviews/:reviewId", protectAdmin, deleteReview);

// ==========================================
// ADMIN ORDER MANAGEMENT
// ==========================================

// Get all customer orders
router.get("/orders", protectAdmin, getAllOrders);

// Update order status
router.patch("/orders/:orderId/status", protectAdmin, updateOrderStatus);

// Delete an order
router.delete("/orders/:orderId", protectAdmin, deleteOrder);

module.exports = router;