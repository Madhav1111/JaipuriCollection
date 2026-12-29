import { useEffect, useState } from "react";

import API from "../../api/api";
import "./CustomerReviews.css";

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

      selectedFiles.forEach((file) => {
        formData.append("images", file);
      });

      const { data } = await API.post(
        `/reviews/product/${productId}`,
        formData,
      );

      // Add the newly published review immediately
      if (data.review) {
        setReviews((previous) => [data.review, ...previous]);
      }

      // Reset form
      setSelectedRating(0);
      setReviewText("");
      setCustomerName("");
      setSelectedFiles([]);

      // Show thank-you popup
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
            onChange={(e) =>
              setSelectedFiles(Array.from(e.target.files || []).slice(0, 4))
            }
          />
        </label>

        {selectedFiles.length > 0 && (
          <p>{selectedFiles.length} photo(s) selected</p>
        )}

        <button
          type="submit"
          className="submit-review-btn"
          disabled={
            !selectedRating ||
            !reviewText.trim() ||
            !customerName.trim() ||
            submitting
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
    </section>
  );
}

export default CustomerReviews;
