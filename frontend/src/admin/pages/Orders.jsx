import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../api/api";
import "../styles/orders.css";

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [deletingOrderId, setDeletingOrderId] = useState(null);
  const [pendingDeleteOrder, setPendingDeleteOrder] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setMessage("");

      const token = localStorage.getItem("adminToken");

      const { data } = await API.get("/admin/orders", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setOrders(data.orders || []);
    } catch (error) {
      console.error("Fetch orders error:", error);
      setMessage(error.response?.data?.message || "Unable to fetch orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    const fetchOrders = async () => {
      try {
        setLoading(true);
        setMessage("");

        const token = localStorage.getItem("adminToken");

        const { data } = await API.get("/admin/orders", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!ignore) {
          setOrders(data.orders || []);
        }
      } catch (error) {
        console.error("Fetch orders error:", error);

        if (!ignore) {
          setMessage(
            error.response?.data?.message || "Unable to fetch orders.",
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchOrders();

    return () => {
      ignore = true;
    };
  }, []);

  const handleStatusChange = async (orderId, status) => {
    try {
      setUpdatingOrderId(orderId);
      setMessage("");

      const token = localStorage.getItem("adminToken");

      const { data } = await API.patch(
        `/admin/orders/${orderId}/status`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setOrders((previous) =>
        previous.map((order) => (order._id === orderId ? data.order : order)),
      );

      setSelectedOrder((previous) =>
        previous?._id === orderId ? data.order : previous,
      );

      setMessage(data.message || "Order status updated successfully.");
    } catch (error) {
      console.error("Update order status error:", error);
      setMessage(
        error.response?.data?.message || "Unable to update order status.",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Ask for delete confirmation
  const handleDeleteOrder = (order) => {
    setPendingDeleteOrder(order);
  };

  // Delete order permanently
  const confirmDeleteOrder = async () => {
    if (!pendingDeleteOrder) return;

    const orderId = pendingDeleteOrder._id;

    try {
      setDeletingOrderId(orderId);
      setMessage("");

      const token = localStorage.getItem("adminToken");

      const { data } = await API.delete(`/admin/orders/${orderId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setOrders((previous) =>
        previous.filter((order) => order._id !== orderId),
      );

      if (selectedOrder?._id === orderId) {
        setSelectedOrder(null);
      }

      setPendingDeleteOrder(null);
      setMessage(data.message || "Order deleted successfully.");
    } catch (error) {
      console.error("Delete order error:", error);

      setMessage(
        error.response?.data?.message || "Unable to delete order.",
      );
    } finally {
      setDeletingOrderId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesFilter =
        activeFilter === "all" ||
        order.orderStatus === activeFilter ||
        order.paymentMethod === activeFilter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        order._id.toLowerCase().includes(searchText) ||
        order.deliveryAddress?.fullName?.toLowerCase().includes(searchText) ||
        order.deliveryAddress?.phone?.includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [orders, activeFilter, search]);

  const pendingCount = orders.filter(
    (order) => order.orderStatus === "pending",
  ).length;

  const confirmedCount = orders.filter(
    (order) => order.orderStatus === "confirmed",
  ).length;

  const deliveredCount = orders.filter(
    (order) => order.orderStatus === "delivered",
  ).length;

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const formatPrice = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  return (
    <div className="admin-orders">
      <div className="orders-page-header">
        <div>
          <p className="orders-eyebrow">ORDER MANAGEMENT</p>
          <h1>Customer Orders</h1>
          <p>Manage customer purchases and deliveries.</p>
        </div>

        <Link to="/admin/dashboard" className="orders-back-btn">
          ← Dashboard
        </Link>
      </div>

      <div className="orders-stats-grid">
        <div className="orders-stat-card">
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </div>

        <div className="orders-stat-card">
          <span>Pending</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="orders-stat-card">
          <span>Confirmed</span>
          <strong>{confirmedCount}</strong>
        </div>

        <div className="orders-stat-card">
          <span>Delivered</span>
          <strong>{deliveredCount}</strong>
        </div>
      </div>

      <div className="orders-toolbar">
        <input
          type="text"
          placeholder="Search order ID, customer or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <button
          type="button"
          className="orders-refresh-btn"
          onClick={loadOrders}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      <div className="orders-filters">
        {[
          ["all", "All Orders"],
          ["pending", "Pending"],
          ["confirmed", "Confirmed"],
          ["shipped", "Shipped"],
          ["delivered", "Delivered"],
          ["cancelled", "Cancelled"],
          ["cod", "COD"],
          ["upi", "Razorpay"],
        ].map(([value, label]) => (
          <button
            key={value}
            className={activeFilter === value ? "active" : ""}
            onClick={() => setActiveFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {message && <p className="orders-message">{message}</p>}

      {loading ? (
        <p className="orders-loading">Loading customer orders...</p>
      ) : filteredOrders.length === 0 ? (
        <div className="orders-empty">
          <span>📦</span>
          <h2>No orders found</h2>
          <p>Orders matching your selection will appear here.</p>
        </div>
      ) : (
        <div className="orders-list">
          {filteredOrders.map((order) => (
            <article className="admin-order-card" key={order._id}>
              <div className="admin-order-top">
                <div>
                  <span className="order-id-label">ORDER ID</span>
                  <h3>#{order._id.slice(-8).toUpperCase()}</h3>
                  <p>{formatDate(order.createdAt)}</p>
                </div>

                <span className={`order-status-badge ${order.orderStatus}`}>
                  {order.orderStatus}
                </span>
              </div>

              <div className="admin-order-info">
                <div>
                  <span>Customer</span>
                  <strong>{order.deliveryAddress?.fullName || "N/A"}</strong>
                </div>

                <div>
                  <span>Phone</span>
                  <strong>{order.deliveryAddress?.phone || "N/A"}</strong>
                </div>

                <div>
                  <span>Payment</span>
                  <strong>
                    {order.paymentMethod === "cod"
                      ? "Cash on Delivery"
                      : "Razorpay"}
                  </strong>
                </div>

                <div>
                  <span>Amount</span>
                  <strong>{formatPrice(order.subtotal)}</strong>
                </div>
              </div>

              <div className="admin-order-bottom">
                <button
                  type="button"
                  className="view-order-btn"
                  onClick={() => setSelectedOrder(order)}
                >
                  View Details
                </button>

                <select
                  value={order.orderStatus || "pending"}
                  onChange={(e) =>
                    handleStatusChange(order._id, e.target.value)
                  }
                  disabled={updatingOrderId === order._id}
                  aria-label="Update order status"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>

                {updatingOrderId === order._id && (
                  <span className="order-updating">Updating...</span>
                )}

                <button
                  type="button"
                  className="delete-order-btn"
                  onClick={() => handleDeleteOrder(order)}
                  disabled={deletingOrderId === order._id}
                >
                  {deletingOrderId === order._id
                    ? "Deleting..."
                    : "Delete Order"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ORDER DETAILS POPUP */}

      {selectedOrder && (
        <div
          className="order-details-overlay"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="order-details-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="order-details-close"
              onClick={() => setSelectedOrder(null)}
            >
              ×
            </button>

            <p className="orders-eyebrow">ORDER INFORMATION</p>
            <h2 id="order-details-title">
              Order #{selectedOrder._id.slice(-8).toUpperCase()}
            </h2>

            <h3>Customer Details</h3>
            <p>{selectedOrder.deliveryAddress?.fullName}</p>
            <p>{selectedOrder.deliveryAddress?.phone}</p>
            <p>{selectedOrder.deliveryAddress?.email}</p>

            <h3>Delivery Address</h3>
            <p>
              {[
                selectedOrder.deliveryAddress?.address,
                selectedOrder.deliveryAddress?.locality,
                selectedOrder.deliveryAddress?.city,
                selectedOrder.deliveryAddress?.state,
                selectedOrder.deliveryAddress?.pincode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>

            <h3>Ordered Products</h3>

            {selectedOrder.items?.map((item, index) => (
              <div className="order-detail-item" key={index}>
                {item.image && <img src={item.image} alt={item.name} />}

                <div>
                  <strong>{item.name}</strong>
                  <p>Quantity: {item.quantity}</p>
                  {item.selectedSize && <p>Size: {item.selectedSize}</p>}
                  <p>{formatPrice(item.price)} each</p>
                </div>
              </div>
            ))}

            <div className="order-detail-total">
              <span>Total Amount</span>
              <strong>{formatPrice(selectedOrder.subtotal)}</strong>
            </div>

            <p>
              Payment:{" "}
              {selectedOrder.paymentMethod === "cod" ? "COD" : "Razorpay"}
            </p>
            <p>Payment status: {selectedOrder.paymentStatus}</p>
            <p>Order status: {selectedOrder.orderStatus}</p>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION POPUP */}

      {pendingDeleteOrder && (
        <div
          className="order-details-overlay"
          onClick={() => {
            if (!deletingOrderId) {
              setPendingDeleteOrder(null);
            }
          }}
        >
          <div
            className="order-details-popup delete-order-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-order-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="order-details-close"
              onClick={() => setPendingDeleteOrder(null)}
              disabled={!!deletingOrderId}
            >
              ×
            </button>

            <p className="orders-eyebrow">ORDER MANAGEMENT</p>

            <h2 id="delete-order-title">Delete This Order?</h2>

            <p>
              Are you sure you want to permanently delete order #
              {pendingDeleteOrder._id.slice(-8).toUpperCase()}?
            </p>

            <p>This action cannot be undone.</p>

            <div className="delete-order-actions">
              <button
                type="button"
                className="confirm-delete-order-btn"
                onClick={confirmDeleteOrder}
                disabled={!!deletingOrderId}
              >
                {deletingOrderId ? "Deleting..." : "Yes, Delete Order"}
              </button>

              <button
                type="button"
                className="cancel-delete-order-btn"
                onClick={() => setPendingDeleteOrder(null)}
                disabled={!!deletingOrderId}
              >
                Keep Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Orders;