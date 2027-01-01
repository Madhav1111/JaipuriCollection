const express = require("express");

const {
  registerCustomer,
  loginCustomer,
  getCustomerProfile,
  updateCustomerProfile,
  forgotCustomerPassword,
} = require("../controllers/customerController");

const protectCustomer = require("../middleware/customerAuthMiddleware");

const router = express.Router();

// ==========================================
// CUSTOMER AUTHENTICATION
// ==========================================

// Customer registration
router.post("/register", registerCustomer);

// Customer login
router.post("/login", loginCustomer);

// Forgot password
router.post("/forgot-password", forgotCustomerPassword);

// ==========================================
// CUSTOMER PROFILE
// ==========================================

// Get logged-in customer profile
router.get("/profile", protectCustomer, getCustomerProfile);

// Update logged-in customer profile
router.patch("/profile", protectCustomer, updateCustomerProfile);

module.exports = router;