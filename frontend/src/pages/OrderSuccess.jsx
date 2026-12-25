import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../api/api";

function OrderSuccess() {
  const navigate = useNavigate();
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const response = await API.get(`/orders/${orderId}`);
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

    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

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
        <button onClick={() => navigate("/")}>Return to Home</button>
      </main>
    );
  }

  return (
    <main className="order-success">
      <h1>Thank you for your order!</h1>
      <p>Your order has been placed successfully.</p>

      <p>Order ID: {order._id}</p>

      <p>Amount: ₹{order.subtotal}</p>

      <p>
        Payment Method:{" "}
        {order.paymentMethod === "upi" ? "UPI" : "Cash on Delivery"}
      </p>

      <p>Payment Status: {order.paymentStatus}</p>

      <h3>Items Ordered</h3>

      {order.items.map((item, index) => (
        <div key={item._id || index}>
          <p>{item.name}</p>
          <p>Quantity: {item.quantity}</p>
          <p>Price: ₹{item.price}</p>
        </div>
      ))}

      <button onClick={() => navigate("/")}>Continue Shopping</button>
    </main>
  );
}

export default OrderSuccess;
