import { useLocation, useNavigate } from "react-router-dom";

function OrderSuccess() {
  const location = useLocation();
  const navigate = useNavigate();

  const order = location.state;

  if (!order) {
    return (
      <main>
        <h2>Order details unavailable</h2>
        <button onClick={() => navigate("/")}>
          Return to Home
        </button>
      </main>
    );
  }

  return (
    <main className="order-success">
      <h1>Thank you for your order!</h1>
      <p>Your order has been placed successfully.</p>

      <p>Order ID: {order.orderId}</p>
      <p>Amount: ₹{order.amount}</p>

      <button onClick={() => navigate("/")}>
        Continue Shopping
      </button>
    </main>
  );
}

export default OrderSuccess;