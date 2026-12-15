import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import AuthProvider from "./context/AuthProvider.jsx";
import ShopProvider from "./context/ShopProvider.jsx";
import ToastProvider from "./context/ToastProvider.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import RequireRole from "./components/RequireRole.jsx";
import Home from "./pages/Home.jsx";
import Search from "./pages/Search.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import Orders from "./pages/Orders.jsx";
import OrderDetail from "./pages/OrderDetail.jsx";
import Watchlist from "./pages/Watchlist.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Account from "./pages/Account.jsx";
import Stores from "./pages/Stores.jsx";
import SellerStore from "./pages/SellerStore.jsx";
import SellerDashboard from "./pages/seller/SellerDashboard.jsx";
import ProductForm from "./pages/seller/ProductForm.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import NotFound from "./pages/NotFound.jsx";

function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => window.scrollTo(0, 0), [pathname]);
    return null;
}

export default function App() {
    return (
        <BrowserRouter>
            <ToastProvider>
                <AuthProvider>
                    <ShopProvider>
                        <ScrollToTop />
                        <div className="app-shell">
                            <Navbar />
                            <Routes>
                                <Route path="/" element={<Home />} />
                                <Route path="/search" element={<Search />} />
                                <Route path="/products/:id" element={<ProductDetail />} />
                                <Route path="/sellers" element={<Stores />} />
                                <Route path="/sellers/:id" element={<SellerStore />} />
                                <Route path="/cart" element={<Cart />} />
                                <Route path="/watchlist" element={<Watchlist />} />
                                <Route path="/login" element={<Login />} />
                                <Route path="/register" element={<Register />} />

                                <Route path="/checkout" element={<RequireRole roles={["CUSTOMER"]}><Checkout /></RequireRole>} />
                                <Route path="/orders" element={<RequireRole roles={["CUSTOMER"]}><Orders /></RequireRole>} />
                                <Route path="/orders/:id" element={<RequireRole><OrderDetail /></RequireRole>} />
                                <Route path="/account" element={<RequireRole><Account /></RequireRole>} />

                                <Route path="/seller" element={<RequireRole roles={["SELLER"]}><SellerDashboard /></RequireRole>} />
                                <Route path="/seller/products/new" element={<RequireRole roles={["SELLER"]}><ProductForm /></RequireRole>} />
                                <Route path="/seller/products/:id/edit" element={<RequireRole roles={["SELLER", "ADMIN"]}><ProductForm /></RequireRole>} />

                                <Route path="/admin" element={<RequireRole roles={["ADMIN"]}><AdminDashboard /></RequireRole>} />

                                <Route path="*" element={<NotFound />} />
                            </Routes>
                            <Footer />
                        </div>
                    </ShopProvider>
                </AuthProvider>
            </ToastProvider>
        </BrowserRouter>
    );
}
