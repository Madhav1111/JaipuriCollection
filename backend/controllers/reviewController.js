const Review = require("../models/Review");
const Product = require("../models/Product");
const mongoose = require("mongoose");

// GET approved reviews for a product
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

// CREATE customer review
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

    const imageUrls = req.files
      ? req.files.map((file) => file.path)
      : [];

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

module.exports = {
  getProductReviews,
  createReview,
};