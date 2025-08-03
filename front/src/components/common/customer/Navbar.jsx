
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Heart, ShoppingCart, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { confirmAlert } from "react-confirm-alert"; // Import react-confirm-alert
import "react-confirm-alert/src/react-confirm-alert.css"; // Import react-confirm-alert CSS
import { useAuth } from "../../../context/AuthContext";
import logo from "../../../assets/images/no-bg-logo-1.png";

const Badge = ({ count }) => (
  <div className="absolute -top-1 -right-1 bg-red-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
    {count}
  </div>
);

const Navbar = () => {
  const { user, logout } = useAuth();
  const isAuthenticated = !!user?.token;
  const customerId = localStorage.getItem("userId");
  const token = sessionStorage.getItem("token") || user?.token;
  const navigate = useNavigate();
  const [csrfToken, setCsrfToken] = useState("");
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileRef = useRef();

  // Fetch CSRF token on mount
  useEffect(() => {
    const fetchCsrfToken = async () => {
      try {
        const res = await axios.get("http://localhost:3000/api/v1/auth/csrf-token", {
          withCredentials: true,
        });
        setCsrfToken(res.data.csrfToken);
      } catch (err) {
        console.error("Failed to fetch CSRF token:", err);
      }
    };
    fetchCsrfToken();
  }, []);

  const handleLogout = () => {
    // Show confirmation alert
    confirmAlert({
      title: "Confirm Logout",
      message: "Are you sure you want to log out?",
      buttons: [
        {
          label: "Yes",
          onClick: async () => {
            if (!token) {
              toast.error("No authentication token found. Please log in again.");
              setTimeout(() => navigate("/login"), 1000);
              return;
            }
            if (!csrfToken) {
              toast.error("Logout unavailable due to missing CSRF token.");
              return;
            }

            try {
              console.log("Sending logout request with token:", token);
              await axios.post(
                "http://localhost:3000/api/v1/auth/logout",
                {},
                {
                  headers: {
                    "X-CSRF-Token": csrfToken,
                    Authorization: `Bearer ${token}`,
                  },
                  withCredentials: true,
                }
              );
              logout();
              localStorage.clear();
              sessionStorage.clear(); // Clear sessionStorage as well
              toast.success("Logged out successfully!");
              setTimeout(() => navigate("/"), 1000);
            } catch (err) {
              console.error("Logout error:", err.response?.data || err.message);
              toast.error(err.response?.data?.message || "Logout failed. Please try again.");
            }
          },
          className: "bg-[#1C69D3] text-white px-4 py-2 rounded-md hover:bg-[#1557B0] transition",
        },
        {
          label: "No",
          onClick: () => setShowProfileMenu(false), // Close profile menu on cancel
          className: "bg-gray-300 text-black px-4 py-2 rounded-md hover:bg-gray-400 transition",
        },
      ],
    });
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const { data: wishlistData } = useQuery({
    queryKey: ["wishlistCount", customerId],
    queryFn: async () => {
      const res = await axios.get(`http://localhost:3000/api/v1/wishlist/customer/${customerId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data?.wishlist || [];
    },
    enabled: isAuthenticated && !!customerId && !!token,
  });

  const { data: cartData } = useQuery({
    queryKey: ["cartCount", customerId],
    queryFn: async () => {
      const res = await axios.get(`http://localhost:3000/api/v1/cart/${customerId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data?.products || [];
    },
    enabled: isAuthenticated && !!customerId && !!token,
  });

  return (
    <nav className="bg-gray-100 border-b border-gray-300 text-black py-4 px-6 sticky top-0 w-full z-50">
      <div className="max-w-screen-xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <NavLink to="/" className="flex items-center space-x-2">
          <img src={logo} alt="Gadget Mart Logo" className="w-12 h-12 object-contain" />
          <span className="text-[20px] font-semibold text-black">Gadget Mart</span>
        </NavLink>

        {/* Menu */}
        <ul className="hidden md:flex space-x-8 text-[20px]">
          {[
            { label: "Home", to: "/" },
            { label: "Shop", to: "/shop" },
            // { label: "Services", to: "/services" },
            { label: "About", to: "/about" },
            { label: "Contact", to: "/contact" },
          ].map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  `${isActive
                    ? "text-[#1C69D3]"
                    : "text-gray-700 hover:text-[#1C69D3]"} 
                    transition-colors duration-200`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Right-side icons and auth */}
        <div className="flex items-center space-x-4 relative" ref={profileRef}>
          {isAuthenticated ? (
            <>
              <NavLink to="/wishlist" title="Wishlist" className="relative">
                <div className="p-2 rounded-full hover:bg-gray-200 transition">
                  <Heart className="w-6 h-6 text-black" />
                </div>
                {wishlistData?.length > 0 && <Badge count={wishlistData.length} />}
              </NavLink>

              <NavLink to="/cart" title="Cart" className="relative">
                <div className="p-2 rounded-full hover:bg-gray-200 transition">
                  <ShoppingCart className="w-6 h-6 text-black" />
                </div>
                {cartData?.length > 0 && <Badge count={cartData.length} />}
              </NavLink>

              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="p-2 rounded-full hover:bg-gray-200 transition relative"
              >
                <User className="w-6 h-6 text-black" />
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 top-14 w-52 bg-white border border-gray-300 rounded-md shadow-lg z-10">
                  <NavLink
                    to="/profile"
                    className="block px-4 py-3 text-[17px] hover:bg-gray-100 text-black"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    My Account
                  </NavLink>
                  <NavLink
                    to="/my-orders"
                    className="block px-4 py-3 text-[17px] hover:bg-gray-100 text-black"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    My Orders
                  </NavLink>
                  <button
                    onClick={handleLogout}
                    className="block w-full text-left px-4 py-3 text-[17px] hover:bg-gray-100 text-red-500"
                  >
                    Log Out
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="bg-[#1C69D3] text-white px-5 py-2 text-[20px] rounded-md flex items-center space-x-2 hover:bg-[#1557B0] transition"
              >
                <User className="w-6 h-6" />
                <span>Login</span>
              </NavLink>
              <NavLink
                to="/register-step1"
                className="bg-white px-6 py-2 rounded-md text-[#1C69D3] text-[20px] hover:bg-[#1C69D3] hover:text-white transition"
                style={{ border: "1px solid #1C69D3" }}
              >
                Sign Up
              </NavLink>
            </>
          )}
        </div>
      </div>
      <ToastContainer position="top-right" autoClose={4000} hideProgressBar theme="light" />
    </nav>
  );
};

export default Navbar;
