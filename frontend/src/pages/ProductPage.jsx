import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import API from "../api/api";

import AnnouncementBar from "../components/AnnouncementBar/AnnouncementBar";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import ProductGallery from "../components/ProductGallery/ProductGallery";
import ProductInfo from "../components/ProductInfo/ProductInfo";
import YouMayAlsoLike from "../components/YouMayAlsoLike/YouMayAlsoLike";
import CustomerReviews from "../components/CustomerReviews/CustomerReviews";

import "../styles/productpage.css";

function ProductPage() {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const { data } = await API.get(`/products/${id}`)

        setProduct(data.product);
      } catch (error) {
        console.error(error);
        setError("Product not found.");
      }
    };

    fetchProduct();
  }, [id]);

  if (error) {
    return <h2 style={{ textAlign: "center" }}>{error}</h2>;
  }

  if (!product) {
  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <div className="product-loading">
        <div className="product-loading-spinner"></div>

        <h2>Loading Product</h2>

        <p>Please wait while we prepare your selection...</p>
      </div>

      <Footer />
    </>
  );
}

  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <main className="product-page">
        <ProductGallery product={product} />

        <ProductInfo product={product} />

        <YouMayAlsoLike product={product} />

        <CustomerReviews productId={product._id} />
      </main>

      <Footer />
    </>
  );
}

export default ProductPage;