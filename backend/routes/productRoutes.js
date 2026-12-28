const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");
const protectAdmin = require("../middleware/authMiddleware");

const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");

// PUBLIC ROUTES

// GET all products
router.get("/", getProducts);

// GET single product
router.get("/:id", getProduct);

// PROTECTED ADMIN ROUTES

// CREATE product
router.post(
  "/",
  protectAdmin,
  upload.array("images", 6),
  createProduct
);

// UPDATE product
router.put(
  "/:id",
  protectAdmin,
  upload.array("images", 6),
  updateProduct
);

// DELETE product
router.delete("/:id", protectAdmin, deleteProduct);

module.exports = router;