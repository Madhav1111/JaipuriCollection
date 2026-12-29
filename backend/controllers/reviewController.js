const Review = require("../models/Review");
const Product = require("../models/Product");
const mongoose = require("mongoose");
const crypto = require("crypto");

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
    const { name, rating, comment, browserKey } = req.body;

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

    if (typeof browserKey !== "string" || browserKey.length < 20) {
      return res.status(400).json({
        success: false,
        message: "Invalid browser identification.",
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

    // Hash browser key before storing it
    const browserKeyHash = crypto
      .createHash("sha256")
      .update(browserKey)
      .digest("hex");

    // Prevent duplicate reviews from the same browser for this product
    const existingReview = await Review.findOne({
      product: productId,
      browserKeyHash,
    });

    if (existingReview) {
      return res.status(409).json({
        success: false,
        message:
          "You have already reviewed this product. Delete your previous review before submitting another.",
      });
    }

    const imageUrls = req.files ? req.files.map((file) => file.path) : [];

    // Generate private customer deletion token
    const deleteToken = crypto.randomBytes(32).toString("hex");

    const deleteTokenHash = crypto
      .createHash("sha256")
      .update(deleteToken)
      .digest("hex");

    const review = await Review.create({
      product: productId,
      name: name.trim(),
      rating: numericRating,
      comment: comment.trim(),
      images: imageUrls,
      approved: true,
      deleteTokenHash,
      browserKeyHash,
    });

    res.status(201).json({
      success: true,
      message: "Thank you! Your review has been published successfully.",
      review,
      deleteToken,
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
// CUSTOMER: DELETE OWN REVIEW
// ==========================================

const deleteOwnReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { deleteToken } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    if (typeof deleteToken !== "string" || !deleteToken) {
      return res.status(401).json({
        success: false,
        message: "Deletion permission is required.",
      });
    }

    const deleteTokenHash = crypto
      .createHash("sha256")
      .update(deleteToken)
      .digest("hex");

    const review = await Review.findOneAndDelete({
      _id: reviewId,
      deleteTokenHash,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found or deletion permission is invalid.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Your review has been deleted successfully.",
    });
  } catch (error) {
    console.error("Delete own review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete your review.",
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
  deleteOwnReview,
  getPendingReviews,
  getPublishedReviews,
  approveReview,
  deleteReview,
};
