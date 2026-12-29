import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../api/api";
import "../styles/reviews.css";

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [message, setMessage] = useState("");

  // ==========================================
  // FETCH REVIEWS
  // ==========================================

  const loadReviews = async (tab = activeTab) => {
    try {
      setLoading(true);
      setMessage("");

      const token = localStorage.getItem("adminToken");
      const endpoint =
        tab === "pending" ? "/admin/reviews" : "/admin/reviews/published";

      const { data } = await API.get(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setReviews(data.reviews || []);
    } catch (error) {
      console.error("Fetch reviews error:", error);
      setMessage(error.response?.data?.message || "Unable to fetch reviews.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    const fetchPendingReviews = async () => {
      try {
        const token = localStorage.getItem("adminToken");

        const { data } = await API.get("/admin/reviews", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!ignore) {
          setReviews(data.reviews || []);
        }
      } catch (error) {
        console.error("Fetch pending reviews error:", error);

        if (!ignore) {
          setMessage(
            error.response?.data?.message || "Unable to fetch reviews.",
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchPendingReviews();

    return () => {
      ignore = true;
    };
  }, []);

  // ==========================================
  // CHANGE TAB
  // ==========================================

  const handleTabChange = (tab) => {
    if (tab === activeTab) return;

    setActiveTab(tab);
    loadReviews(tab);
  };

  // ==========================================
  // APPROVE REVIEW
  // ==========================================

  const handleApprove = async (reviewId) => {
    try {
      setActionLoading(reviewId);
      setMessage("");

      const token = localStorage.getItem("adminToken");

      const { data } = await API.patch(
        `/admin/reviews/${reviewId}/approve`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setReviews((previous) =>
        previous.filter((review) => review._id !== reviewId),
      );

      setMessage(data.message || "Review approved successfully.");
    } catch (error) {
      console.error("Approve review error:", error);
      setMessage(error.response?.data?.message || "Unable to approve review.");
    } finally {
      setActionLoading(null);
    }
  };

  // ==========================================
  // DELETE REVIEW
  // ==========================================

  const handleDelete = async (reviewId) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this review?",
    );

    if (!confirmed) return;

    try {
      setActionLoading(reviewId);
      setMessage("");

      const token = localStorage.getItem("adminToken");

      const { data } = await API.delete(`/admin/reviews/${reviewId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setReviews((previous) =>
        previous.filter((review) => review._id !== reviewId),
      );

      setMessage(data.message || "Review deleted successfully.");
    } catch (error) {
      console.error("Delete review error:", error);
      setMessage(error.response?.data?.message || "Unable to delete review.");
    } finally {
      setActionLoading(null);
    }
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="admin-reviews">
      <div className="reviews-page-header">
        <div>
          <p className="reviews-eyebrow">CUSTOMER EXPERIENCE</p>
          <h1>Customer Reviews</h1>
          <p>Review and manage customer feedback.</p>
        </div>

        <Link to="/admin/dashboard" className="reviews-back-btn">
          ← Dashboard
        </Link>
      </div>

      {/* TABS */}

      <div className="reviews-tabs">
        <button
          className={`review-tab ${activeTab === "pending" ? "active" : ""}`}
          onClick={() => handleTabChange("pending")}
        >
          Pending
        </button>

        <button
          className={`review-tab ${activeTab === "published" ? "active" : ""}`}
          onClick={() => handleTabChange("published")}
        >
          Published
        </button>
      </div>

      <div className="reviews-count-card">
        <span>
          {activeTab === "pending" ? "Pending Reviews" : "Published Reviews"}
        </span>
        <strong>{reviews.length}</strong>
      </div>

      {message && <p className="reviews-message">{message}</p>}

      {loading ? (
        <p className="reviews-loading">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="reviews-empty">
          <span>✦</span>
          <h2>
            {activeTab === "pending"
              ? "All caught up!"
              : "No published reviews yet"}
          </h2>
          <p>
            {activeTab === "pending"
              ? "There are no pending customer reviews right now."
              : "Approved customer reviews will appear here."}
          </p>
        </div>
      ) : (
        <div className="admin-reviews-list">
          {reviews.map((review) => (
            <article className="admin-review-card" key={review._id}>
              <div className="admin-review-top">
                <div>
                  <h3>{review.name}</h3>

                  <div className="admin-review-stars">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </div>
                </div>

                <span>
                  {new Date(review.createdAt).toLocaleDateString("en-IN")}
                </span>
              </div>

              <div className="admin-review-product">
                Product: {review.product?.name || "Product unavailable"}
              </div>

              <p className="admin-review-comment">{review.comment}</p>

              {review.images?.length > 0 && (
                <div className="admin-review-images">
                  {review.images.map((image, index) => (
                    <a
                      href={image}
                      target="_blank"
                      rel="noreferrer"
                      key={index}
                    >
                      <img src={image} alt={`Review by ${review.name}`} />
                    </a>
                  ))}
                </div>
              )}

              <div className="admin-review-actions">
                {activeTab === "pending" && (
                  <button
                    className="approve-review-btn"
                    onClick={() => handleApprove(review._id)}
                    disabled={actionLoading === review._id}
                  >
                    {actionLoading === review._id
                      ? "Please wait..."
                      : "✓ Approve"}
                  </button>
                )}

                <button
                  className="delete-review-btn"
                  onClick={() => handleDelete(review._id)}
                  disabled={actionLoading === review._id}
                >
                  {actionLoading === review._id ? "Please wait..." : "Delete"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Reviews;
