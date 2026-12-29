const Review = require("../models/Review");
const Product = require("../models/Product");
const mongoose = require("mongoose");

// ==========================================
// GET APPROVED REVIEWS FOR A PRODUCT
// ==========================================

const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const reviews = await Review.find({
      product: productId,
      approved: true,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    console.error("Get reviews error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch reviews.",
    });
  }
};

// ==========================================
// CREATE CUSTOMER REVIEW
// ==========================================

const createReview = async (req, res) => {
  try {
    const { productId } = req.params;
    const { name, rating, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (!name?.trim() || !comment?.trim() || rating === undefined) {
      return res.status(400).json({
        success: false,
        message: "Name, rating and comment are required.",
      });
    }

    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5.",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const imageUrls = req.files ? req.files.map((file) => file.path) : [];

    const review = await Review.create({
      product: productId,
      name: name.trim(),
      rating: numericRating,
      comment: comment.trim(),
      images: imageUrls,
      approved: false,
    });

    res.status(201).json({
      success: true,
      message: "Review submitted successfully. It will appear after approval.",
      review,
    });
  } catch (error) {
    console.error("Create review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit review.",
    });
  }
};

// ==========================================
// ADMIN: GET ALL PENDING REVIEWS
// ==========================================

const getPendingReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      approved: false,
    })
      .populate("product", "name images")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    console.error("Get pending reviews error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch pending reviews.",
    });
  }
};
// ==========================================
// ADMIN: GET ALL PUBLISHED REVIEWS
// ==========================================

const getPublishedReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      approved: true,
    })
      .populate("product", "name images")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    console.error("Get published reviews error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch published reviews.",
    });
  }
};

// ==========================================
// ADMIN: APPROVE CUSTOMER REVIEW
// ==========================================

const approveReview = async (req, res) => {
  try {
    const { reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    const review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    if (review.approved) {
      return res.status(400).json({
        success: false,
        message: "Review is already approved.",
      });
    }

    review.approved = true;

    await review.save();

    res.status(200).json({
      success: true,
      message: "Review approved successfully.",
      review,
    });
  } catch (error) {
    console.error("Approve review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to approve review.",
    });
  }
};

// ==========================================
// ADMIN: DELETE CUSTOMER REVIEW
// ==========================================

const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    const review = await Review.findByIdAndDelete(reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Review deleted successfully.",
    });
  } catch (error) {
    console.error("Delete review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete review.",
    });
  }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================
module.exports = {
  getProductReviews,
  createReview,
  getPendingReviews,
  getPublishedReviews,
  approveReview,
  deleteReview,
};
