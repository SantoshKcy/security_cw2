import { Card } from "@/components/common/ui/card";
import axios from "axios";
import { LayoutDashboard, List, ShoppingBag, User } from "lucide-react";
import { useEffect, useState } from "react";
import { FaTags } from "react-icons/fa";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";

const API_BASE_URL = "http://localhost:3000/api/v1"; // Backend base URL

const Dashboard = () => {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState(0);
  const [orders, setOrders] = useState(0);
  const [products, setProducts] = useState(0);
  const [category, setCategory] = useState(0);
  const [mostViewed, setMostViewed] = useState([]);
  const [csrfToken, setCsrfToken] = useState("");
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");

  // Fetch CSRF token on mount
  useEffect(() => {
    const fetchCsrfToken = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/auth/csrf-token`, {
          withCredentials: true,
        });
        setCsrfToken(res.data.csrfToken);
      } catch (err) {
        console.error("Failed to fetch CSRF token:", err);
        toast.error("Failed to fetch CSRF token", {
          theme: "light",
          containerId: "dashboard-toast",
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch dashboard data
  useEffect(() => {
    const fetchData = async () => {
      if (!isAuthenticated || !token) {
        toast.error("Authentication required. Please log in.", {
          theme: "light",
          containerId: "dashboard-toast",
        });
        logout();
        navigate("/login", { replace: true });
        return;
      }

      try {
        const config = {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "X-CSRF-Token": csrfToken,
          },
          withCredentials: true,
        };

        // Verify token before fetching data
        await axios.get(`${API_BASE_URL}/auth/me`, config);

        const userRes = await axios.get(`${API_BASE_URL}/auth/getCustomers`, config);
        setUsers(userRes.data.count || 0);

        const productRes = await axios.get(`${API_BASE_URL}/product/`, config);
        setProducts(productRes.data.count || 0);

        const categoryRes = await axios.get(`${API_BASE_URL}/category/getCategories`, config);
        setCategory(categoryRes.data.count || 0);

        const orderRes = await axios.get(`${API_BASE_URL}/order/`, config);
        if (Array.isArray(orderRes.data.data)) {
          setOrders(orderRes.data.count || orderRes.data.data.length || 0);
        } else {
          console.error("Expected array for orders, got:", orderRes.data);
          setOrders(0);
        }

        // Uncomment when most-viewed endpoint is available
        // const mostViewedRes = await axios.get(`${API_BASE_URL}/products/most-viewed`, config);
        // setMostViewed(mostViewedRes.data.data || []);
      } catch (err) {
        console.error("Dashboard data error:", err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          toast.error("Authentication failed. Please log in again.", {
            theme: "light",
            containerId: "dashboard-toast",
          });
          logout();
          navigate("/login", { replace: true });
        } else {
          toast.error("Failed to load dashboard data.", {
            theme: "light",
            containerId: "dashboard-toast",
          });
        }
      }
    };

    if (csrfToken) {
      fetchData();
    }
  }, [csrfToken, token, isAuthenticated, logout, navigate]);

  return (
    <div className="p-4 space-y-6 bg-gray-100 font-inter min-h-screen">
      <div className="flex items-center justify-center text-black gap-2 text-2xl font-semibold text-center">
        <LayoutDashboard size={32} className="text-[#1C69D3]" />
        Dashboard
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center gap-4 bg-white border border-[#1C69D3] shadow-md">
          <User size={32} className="text-[#1C69D3]" />
          <div>
            <h2 className="text-lg font-semibold text-gray-700">Users</h2>
            <p className="text-xl font-bold text-[#1C69D3]">{users}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-4 bg-white border border-[#1C69D3] shadow-md">
          <ShoppingBag size={32} className="text-[#1C69D3]" />
          <div>
            <h2 className="text-lg font-semibold text-gray-700">Orders</h2>
            <p className="text-xl font-bold text-[#1C69D3]">{orders}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-4 bg-white border border-[#1C69D3] shadow-md">
          <FaTags size={32} className="text-[#1C69D3]" />
          <div>
            <h2 className="text-lg font-semibold text-gray-700">Categories</h2>
            <p className="text-xl font-bold text-[#1C69D3]">{category}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-4 bg-white border border-[#1C69D3] shadow-md">
          <List size={32} className="text-[#1C69D3]" />
          <div>
            <h2 className="text-lg font-semibold text-gray-700">Products</h2>
            <p className="text-xl font-bold text-[#1C69D3]">{products}</p>
          </div>
        </Card>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4 bg-white shadow-md">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Top Selling Products</h2>
          <ul className="list-disc ml-4 text-gray-700">
            <li>Smartphones – 150 orders</li>
            <li>Wireless Earbuds – 120 orders</li>
            <li>Smart Home Devices – 90 orders</li>
            <li>Gaming Accessories – 70 orders</li>
          </ul>
        </Card>
        <Card className="p-4 bg-white shadow-md">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Recent Orders</h2>
          <ul className="list-disc ml-4 text-gray-700">
            <li>Order #1234 – by Anil, July 1</li>
            <li>Order #1233 – by Sita, June 30</li>
            <li>Order #1232 – by Raj, June 29</li>
            <li>Order #1231 – by Meena, June 28</li>
          </ul>
        </Card>
      </div>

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
        containerId="dashboard-toast"
      />
    </div>
  );
};

export default Dashboard;