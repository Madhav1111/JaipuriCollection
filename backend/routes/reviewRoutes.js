const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");

const {
  getProductReviews,
  createReview,
  deleteOwnReview,
} = require("../controllers/reviewController");

// GET approved reviews for a product
router.get("/product/:productId", getProductReviews);

// POST customer review with optional photos
router.post(
  "/product/:productId",
  upload.array("images", 4),
  createReview
);

// DELETE customer's own review using its private deletion token
router.delete("/:reviewId", deleteOwnReview);

module.exports = router;