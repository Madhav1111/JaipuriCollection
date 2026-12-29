import { useEffect, useState } from "react";
import API from "../../api/api";

import "./CustomerReviews.css";

const compressReviewImage = async (file) => {
  const image = await createImageBitmap(file);

  let width = image.width;
  let height = image.height;

  const maxDimension = 1200;

  if (width > maxDimension || height > maxDimension) {
    const scale = maxDimension / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  const targetSize = 300 * 1024;

  let quality = 0.82;
  let blob;

  while (true) {
    canvas.width = width;
    canvas.height = height;

    context.clearRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, "image/webp", quality);
    });

    if (!blob) {
      image.close();
      throw new Error("Image compression failed.");
    }

    if (blob.size <= targetSize) {
      break;
    }

    if (quality > 0.42) {
      quality -= 0.1;
    } else if (width > 320 && height > 320) {
      width = Math.round(width * 0.85);
      height = Math.round(height * 0.85);
      quality = 0.75;
    } else {
      break;
    }
  }

  image.close();

  return new File([blob], `${file.name.replace(/\.[^/.]+$/, "")}.webp`, {
    type: "image/webp",
  });
};
function CustomerReviews({ productId }) {
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [showThankYou, setShowThankYou] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState(null);
  const [pendingDeleteReviewId, setPendingDeleteReviewId] = useState(null);
  const [compressingPhotos, setCompressingPhotos] = useState(false);

  const handlePhotoSelection = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);

    if (!files.length) return;

    try {
      setCompressingPhotos(true);
      setMessage("");

      const compressedFiles = [];

      for (const file of files) {
        const compressed = await compressReviewImage(file);
        if (compressed.size > 300 * 1024) {
          throw new Error(`${file.name} could not be compressed below 300 KB.`);
        }
        compressedFiles.push(compressed);
      }

      setSelectedFiles(compressedFiles);
    } catch (error) {
      console.error("Photo compression error:", error);
      setSelectedFiles([]);
      setMessage("Unable to process photos. Please try different images.");
    } finally {
      setCompressingPhotos(false);
      e.target.value = "";
    }
  };
  const getBrowserKey = () => {
    const storageKey = `reviewBrowserKey:${productId}`;
    let browserKey = localStorage.getItem(storageKey);
    if (!browserKey) {
      browserKey = crypto.randomUUID();
      localStorage.setItem(storageKey, browserKey);
    }
    return browserKey;
  };
  const getDeleteToken = (reviewId) => {
    return localStorage.getItem(`myReviewDeleteToken:${productId}:${reviewId}`);
  };
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        setLoading(true);
        const { data } = await API.get(`/reviews/product/${productId}`);
        setReviews(data.reviews || []);
      } catch (error) {
        console.error("Fetch reviews error:", error);
      } finally {
        setLoading(false);
      }
    };
    if (productId) {
      fetchReviews();
    }
  }, [productId]);
  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((total, review) => total + review.rating, 0) /
          reviews.length
        ).toFixed(1)
      : "0.0";
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim() || !selectedRating || !reviewText.trim()) {
      setMessage("Please enter your name, rating and review.");
      return;
    }
    try {
      setSubmitting(true);
      setMessage("");
      const formData = new FormData();
      formData.append("name", customerName.trim());
      formData.append("rating", selectedRating);
      formData.append("comment", reviewText.trim());
      formData.append("browserKey", getBrowserKey());
      selectedFiles.forEach((file) => {
        formData.append("images", file);
      });
      const { data } = await API.post(
        `/reviews/product/${productId}`,
        formData,
      );
      if (data.review) {
        setReviews((previous) => [data.review, ...previous]);
        if (data.deleteToken) {
          localStorage.setItem(
            `myReviewDeleteToken:${productId}:${data.review._id}`,
            data.deleteToken,
          );
        }
      }
      setSelectedRating(0);
      setReviewText("");
      setCustomerName("");
      setSelectedFiles([]);
      setShowThankYou(true);
    } catch (error) {
      console.error("Submit review error:", error);
      setMessage(
        error.response?.data?.message ||
          "Unable to submit your review. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteReview = (reviewId) => {
    setPendingDeleteReviewId(reviewId);
  };
  const confirmDeleteReview = async () => {
    const reviewId = pendingDeleteReviewId;
    if (!reviewId) return;
    const deleteToken = getDeleteToken(reviewId);
    try {
      setDeletingReviewId(reviewId);
      setMessage("");
      await API.delete(`/reviews/${reviewId}`, {
        data: { deleteToken },
      });
      setReviews((previous) =>
        previous.filter((review) => review._id !== reviewId),
      );
      localStorage.removeItem(`myReviewDeleteToken:${productId}:${reviewId}`);
      setPendingDeleteReviewId(null);
    } catch (error) {
      console.error("Delete review error:", error);
      setMessage(
        error.response?.data?.message ||
          "Unable to delete your review. Please try again.",
      );
    } finally {
      setDeletingReviewId(null);
    }
  };
  return (
    <section className="customer-reviews">
      <div className="reviews-heading">
        <p>REAL CUSTOMER EXPERIENCES</p>
        <h2>Customer Reviews</h2>
      </div>
      <div className="review-summary">
        <div className="overall-rating">
          <strong>{averageRating}</strong>
          <div>
            <div className="summary-stars">
              {"★".repeat(Math.round(Number(averageRating)))}
            </div>
            <span>{reviews.length} Reviews</span>
          </div>
        </div>
        <button
          className="write-review-btn"
          onClick={() =>
            document
              .getElementById("review-form")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          Write a Review
        </button>
      </div>
      <form id="review-form" className="review-form" onSubmit={handleSubmit}>
        <h3>Share Your Experience</h3>
        <input
          type="text"
          placeholder="Your Name"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          maxLength={60}
          required
        />
        <div className="rating-input">
          <span>Your Rating</span>
          <div className="rating-stars">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                className={star <= selectedRating ? "selected" : ""}
                onClick={() => setSelectedRating(star)}
              >
                ★
              </button>
            ))}
          </div>
        </div>
        <textarea
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          placeholder="Tell us about your experience..."
          rows="4"
          maxLength={1000}
          required
        />
        <label className="photo-upload">
          <span>＋</span>
          <div>
            <strong>Add Photos</strong>
            <small>Show others how it looks in your home</small>
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={compressingPhotos || submitting}
            onChange={handlePhotoSelection}
          />
        </label>
        {compressingPhotos ? (
          <p>Optimising your photos...</p>
        ) : selectedFiles.length > 0 ? (
          <p>{selectedFiles.length} compressed photo(s) ready</p>
        ) : null}
        <button
          type="submit"
          className="submit-review-btn"
          disabled={
            !selectedRating ||
            !reviewText.trim() ||
            !customerName.trim() ||
            submitting ||
            compressingPhotos
          }
        >
          {submitting ? "Submitting..." : "Submit Review"}
        </button>
        {message && <p>{message}</p>}
      </form>
      <div className="reviews-list">
        {loading ? (
          <p>Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p>No approved reviews yet. Be the first to share your experience!</p>
        ) : (
          reviews.map((review) => (
            <article className="review-card" key={review._id}>
              <div className="review-top">
                <div>
                  <h4>{review.name}</h4>
                  <div className="customer-stars">
                    {"★".repeat(review.rating)}
                  </div>
                </div>
                <span>
                  {new Date(review.createdAt).toLocaleDateString("en-IN")}
                </span>
              </div>
              <p className="review-comment">{review.comment}</p>
              {review.images?.map((image, index) => (
                <button
                  className="review-image-btn"
                  key={index}
                  onClick={() => setSelectedImage(image)}
                  type="button"
                >
                  <img src={image} alt={`${review.name}'s review`} />
                </button>
              ))}
              {getDeleteToken(review._id) && (
                <button
                  type="button"
                  className="delete-own-review-btn"
                  onClick={() => handleDeleteReview(review._id)}
                  disabled={deletingReviewId === review._id}
                >
                  {deletingReviewId === review._id
                    ? "Deleting..."
                    : "Delete my review"}
                </button>
              )}
            </article>
          ))
        )}
      </div>
      {/* IMAGE LIGHTBOX */}
      {selectedImage && (
        <div className="review-lightbox" onClick={() => setSelectedImage(null)}>
          <button
            className="lightbox-close"
            onClick={() => setSelectedImage(null)}
          >
            ×
          </button>
          <img
            src={selectedImage}
            alt="Customer review"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
      {/* THANK YOU POPUP */}
      {showThankYou && (
        <div
          className="thankyou-overlay"
          onClick={() => setShowThankYou(false)}
        >
          <div
            className="thankyou-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="thankyou-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="thankyou-close"
              onClick={() => setShowThankYou(false)}
            >
              ×
            </button>
            <div className="thankyou-icon">
              <span>✓</span>
            </div>
            <h2 id="thankyou-title">Thank You!</h2>
            <div className="thankyou-stars">★★★★★</div>
            <h3>Your review means the world to us.</h3>
            <p className="thankyou-note">Your review has been received ❤️</p>
            <button
              className="thankyou-done-btn"
              onClick={() => setShowThankYou(false)}
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}
      {/* LUXURY DELETE CONFIRMATION */}
      {pendingDeleteReviewId && (
        <div
          className="delete-review-overlay"
          onClick={() => {
            if (!deletingReviewId) {
              setPendingDeleteReviewId(null);
            }
          }}
        >
          <div
            className="delete-review-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-review-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="delete-review-close"
              onClick={() => setPendingDeleteReviewId(null)}
              disabled={!!deletingReviewId}
            >
              ×
            </button>
            <div className="delete-review-icon">✕</div>
            <h2 id="delete-review-title">Delete Review?</h2>
            <p>
              Are you sure you want to remove your review? This action cannot be
              undone.
            </p>
            <div className="delete-review-actions">
              <button
                className="confirm-delete-btn"
                onClick={confirmDeleteReview}
                disabled={!!deletingReviewId}
              >
                {deletingReviewId ? "Deleting..." : "Yes, Delete Review"}
              </button>
              <button
                className="cancel-delete-btn"
                onClick={() => setPendingDeleteReviewId(null)}
                disabled={!!deletingReviewId}
              >
                Keep My Review
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
export default CustomerReviews;
