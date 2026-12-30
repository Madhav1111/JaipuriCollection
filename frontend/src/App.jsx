import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Collection from "./pages/Collection";
import ProductPage from "./pages/ProductPage";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import ScrollToTop from "./components/ScrollToTop/ScrollToTop";

import Login from "./admin/pages/Login";
import Dashboard from "./admin/pages/Dashboard";
import Products from "./admin/pages/Products";
import AddProduct from "./admin/pages/AddProduct";
import EditProduct from "./admin/pages/EditProduct";
import Trending from "./admin/pages/Trending";
import ProductDetails from "./admin/pages/ProductDetails";
import EditProductDetails from "./admin/pages/EditProductDetails";
import ProtectedRoute from "./admin/ProtectedRoute";

import VipHome from "./vip/pages/VipHome";
import OrderSuccess from "./pages/OrderSuccess";
import Reviews from "./admin/pages/Reviews";
import Orders from "./admin/pages/Orders";

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />

      <Routes>
        {/* PUBLIC ROUTES */}
        <Route path="/" element={<Home />} />
        <Route path="/collection/:slug" element={<Collection />} />
        <Route path="/product/:id" element={<ProductPage />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/vip" element={<VipHome />} />
        <Route path="/order-success/:orderId" element={<OrderSuccess />} />

        {/* ADMIN LOGIN - PUBLIC */}
        <Route path="/admin/login" element={<Login />} />

        {/* PROTECTED ADMIN ROUTES */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin/dashboard" element={<Dashboard />} />

          <Route path="/admin/products" element={<Products />} />

          <Route path="/admin/products/add" element={<AddProduct />} />

          <Route path="/admin/products/edit/:id" element={<EditProduct />} />

          <Route path="/admin/trending" element={<Trending />} />

          <Route path="/admin/product-details" element={<ProductDetails />} />
          
          <Route path="/admin/orders" element={<Orders />} />

          <Route
            path="/admin/product-details/:id"
            element={<EditProductDetails />}
          />

          <Route path="/admin/reviews" element={<Reviews />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
