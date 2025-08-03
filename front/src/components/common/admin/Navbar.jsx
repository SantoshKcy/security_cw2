import axios from "axios";
import { useEffect, useState } from "react";
import { confirmAlert } from "react-confirm-alert";
import "react-confirm-alert/src/react-confirm-alert.css";
import { FaChevronDown } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useAuth } from "../../../context/AuthContext";
import defaultProfile from "/src/assets/images/profile.png";

const Navbar = () => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [username, setUsername] = useState("Admin");
  const [profilePic, setProfilePic] = useState("");
  const [csrfToken, setCsrfToken] = useState("");
  const { logout } = useAuth();
  const navigate = useNavigate();

  const userId = localStorage.getItem("userId");
  const token = sessionStorage.getItem("token");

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
        toast.error("Failed to fetch CSRF token.", { theme: "light" });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch admin user details
  useEffect(() => {
    const fetchUser = async () => {
      if (!userId || !token) {
        toast.error("Authentication required. Please log in.", { theme: "light" });
        setTimeout(() => navigate("/login"), 1000);
        return;
      }

      try {
        const res = await axios.get("http://localhost:3000/api/v1/auth/me", {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          withCredentials: true,
        });

        const user = res.data?.data;
        if (user?.role !== "admin") {
          toast.error("Access denied. Admin privileges required.", { theme: "light" });
          setTimeout(() => navigate("/login"), 1000);
          return;
        }

        setUsername(user?.username || "Admin");
        setProfilePic(user?.image || "");
      } catch (err) {
        console.error("Failed to fetch user:", err);
        toast.error(err.response?.data?.message || "Failed to fetch admin data.", { theme: "light" });
      }
    };

    fetchUser();
  }, [userId, token, navigate]);

  const handleDropdownClick = () => {
    setShowDropdown(false);
  };

  const handleLogout = () => {
    confirmAlert({
      title: "Confirm Logout",
      message: "Are you sure you want to log out?",
      buttons: [
        {
          label: "Yes",
          onClick: async () => {
            if (!token) {
              toast.error("No authentication token found. Please log in again.", { theme: "light" });
              setTimeout(() => navigate("/login"), 1000);
              return;
            }
            if (!csrfToken) {
              toast.error("Logout unavailable due to missing CSRF token.", { theme: "light" });
              return;
            }

            try {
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
              sessionStorage.clear();
              toast.success("Logged out successfully!", { theme: "light" });
              setTimeout(() => navigate("/login"), 1000);
            } catch (err) {
              console.error("Logout error:", err.response?.data || err.message);
              toast.error(err.response?.data?.message || "Logout failed. Please try again.", {
                theme: "light",
              });
            }
          },
          className: "bg-[#1C69D3] text-white px-4 py-2 rounded-md hover:bg-[#1557B0] transition",
        },
        {
          label: "No",
          onClick: () => setShowDropdown(false),
          className: "bg-gray-300 text-black px-4 py-2 rounded-md hover:bg-gray-400 transition",
        },
      ],
    });
  };

  return (
    <>
      <nav className="fixed top-0 left-0 w-full flex justify-between items-center bg-gray-100 shadow-md px-6 py-4 z-50">
        <div className="flex items-center gap-2">
          <Link to="/admin/dashboard" className="flex items-center gap-2">
            <img src="/src/assets/images/no-bg-logo-1.png" alt="Gadget Mart" className="w-10 h-10" />
            <span className="text-xl font-semibold text-[#1C69D3]">Gadget Mart</span>
          </Link>
        </div>

        <div className="flex items-center gap-6">
          <div className="relative">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center gap-2"
            >
              <span className="text-black text-[17px]">Hello, {username}</span>
              <img
                src={profilePic ? `http://localhost:3000/uploads/${profilePic}` : defaultProfile}
                alt="Profile"
                className="w-8 h-8 rounded-full border"
              />
              <FaChevronDown className="text-black" />
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-2 w-40 bg-white shadow-lg rounded-md">
                <ul className="text-black">
                  <li className="px-4 py-2 hover:bg-gray-100 cursor-pointer">
                    <Link to="/admin/setting" onClick={handleDropdownClick}>
                      Setting
                    </Link>
                  </li>
                  <li
                    className="px-4 py-2 hover:bg-gray-100 text-red-800 cursor-pointer"
                    onClick={handleLogout}
                  >
                    Logout
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </nav>
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </>
  );
};

export default Navbar;
