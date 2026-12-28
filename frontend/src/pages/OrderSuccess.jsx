import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import API from "../api/api";
import "../styles/ordersuccess.css";

function OrderSuccess() {
  const navigate = useNavigate();
  const { orderId } = useParams();
  const location = useLocation();
  const orderAccessToken =
    location.state?.orderAccessToken ||
    sessionStorage.getItem(`orderAccessToken:${orderId}`);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const response = await API.get(`/orders/${orderId}`, {
          headers: {
            Authorization: `Bearer ${orderAccessToken}`,
          },
        });
        setOrder(response.data.order);
      } catch (err) {
        console.error("Fetch order error:", err);
        setError(
          err.response?.data?.message || "Unable to load your order details.",
        );
      } finally {
        setLoading(false);
      }
    };

    if (!orderId || !orderAccessToken) return;

    fetchOrder();
  }, [orderId, orderAccessToken]);

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const copyOrderId = async () => {
    const text = order._id;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";

        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        const copied = document.execCommand("copy");
        textArea.remove();

        if (!copied) {
          throw new Error("Copy failed");
        }
      }

      alert("Order ID copied!");
    } catch (error) {
      console.error("Copy error:", error);
      alert("Unable to copy Order ID.");
    }
  };
  if (!orderAccessToken) {
    return (
      <main className="order-success">
        <h2>Order details unavailable</h2>
        <p>Order access token is missing. Please contact support.</p>
        <button
          className="order-success-continue"
          onClick={() => navigate("/")}
        >
          Return to Home
        </button>
      </main>
    );
  }
  if (loading) {
    return (
      <main className="order-success">
        <h2>Loading your order details...</h2>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="order-success">
        <h2>Order details unavailable</h2>
        <p>{error}</p>
        <button
          className="order-success-continue"
          onClick={() => navigate("/")}
        >
          Return to Home
        </button>
      </main>
    );
  }

  const totalItems = order.items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  return (
    <main className="order-success">
      {/* Header */}
      <header className="order-success-header">
        <button
          type="button"
          className="order-success-back"
          onClick={() => navigate("/")}
          aria-label="Go to home"
        >
          ←
        </button>

        <div className="order-success-logo-wrapper">
          <img
            src="/images/logo.png"
            alt="Jaipuri Collections"
            className="order-success-logo"
          />
        </div>
      </header>

      {/* Success Message */}
      <section className="order-success-hero">
        <div className="order-success-icon">✓</div>

        <h1>Thank you for your order!</h1>

        <p>Your order has been placed successfully.</p>
      </section>

      {/* Order Information */}
      <section className="order-success-card">
        <div>
          <small>Order ID</small>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <strong className="order-success-order-id">{order._id}</strong>

            <button
              type="button"
              onClick={copyOrderId}
              aria-label="Copy order ID"
              className="order-success-copy"
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="8" y="8" width="13" height="13" rx="2" />
                <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
              </svg>
            </button>
          </div>
        </div>

        <div className="order-success-info-grid">
          <div>
            <small>Amount</small>
            <strong>{formatPrice(order.subtotal)}</strong>
          </div>

          <div>
            <small>Payment Status</small>
            <strong
              className={
                order.paymentStatus === "paid" ? "order-success-paid" : ""
              }
            >
              {order.paymentStatus === "paid"
                ? "Paid"
                : order.paymentStatus === "cod"
                  ? "COD"
                  : order.paymentStatus}
            </strong>
          </div>

          <div>
            <small>Payment Method</small>
            <strong>
              {order.paymentMethod === "upi" ? "UPI" : "Cash on Delivery"}
            </strong>
          </div>
        </div>
      </section>

      {/* Items Ordered */}
      <section className="order-success-card">
        <h2>
          ♧ &nbsp; Items Ordered
          <span
            style={{
              float: "right",
              fontSize: "14px",
              color: "#271b18",
              fontWeight: "normal",
            }}
          >
            {totalItems} items
          </span>
        </h2>

        {order.items.map((item, index) => (
          <div className="order-success-product" key={item._id || index}>
            <img
              src={item.image || "/images/placeholder.jpg"}
              alt={item.name || "Product"}
            />

            <div>
              <h3>{item.name}</h3>

              <p>Quantity: {item.quantity}</p>

              <p>Price: {formatPrice(item.price)}</p>

              {item.selectedSize && <p>Size: {item.selectedSize}</p>}

              <strong className="order-success-product-price">
                {formatPrice(item.price * item.quantity)}
              </strong>
            </div>
          </div>
        ))}
      </section>

      {/* Delivery Address */}
      <section className="order-success-card">
        <h2>♧ &nbsp; Delivery Address</h2>

        <div className="order-success-address">
          <strong>{order.deliveryAddress.fullName}</strong>

          <p>
            {order.deliveryAddress.address}
            {order.deliveryAddress.locality
              ? `, ${order.deliveryAddress.locality}`
              : ""}
            , {order.deliveryAddress.city}, {order.deliveryAddress.state} -{" "}
            {order.deliveryAddress.pincode}
          </p>

          <p>{order.deliveryAddress.phone}</p>
        </div>
      </section>

      {/* What's Next */}
      <section className="order-success-card">
        <h2>♧ &nbsp; What's Next?</h2>

        <div className="order-success-timeline">
          <div className="order-success-step">
            <span className="order-success-step-marker"></span>
            <div>
              <strong>Order Confirmed</strong>
              <p>We've received your order.</p>
            </div>
          </div>

          <div className="order-success-step">
            <span className="order-success-step-marker"></span>
            <div>
              <strong>Order Processing</strong>
              <p>We'll prepare your order shortly.</p>
            </div>
          </div>

          <div className="order-success-step">
            <span className="order-success-step-marker"></span>
            <div>
              <strong>Out for Delivery</strong>
              <p>You'll receive a delivery update.</p>
            </div>
          </div>

          <div className="order-success-step">
            <span className="order-success-step-marker"></span>
            <div>
              <strong>Delivered</strong>
              <p>Enjoy your order!</p>
            </div>
          </div>
        </div>
      </section>

      {/* Continue Shopping */}
      <button
        type="button"
        className="order-success-continue"
        onClick={() => navigate("/")}
      >
        Continue Shopping&nbsp; →
      </button>
    </main>
  );
}

export default OrderSuccess;
