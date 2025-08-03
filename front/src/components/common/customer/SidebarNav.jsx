
import { LogOut, Settings, CalendarCheck, Truck, Trash2, User } from "lucide-react";
import { confirmAlert } from "react-confirm-alert";
import "react-confirm-alert/src/react-confirm-alert.css";
import { useLocation, useNavigate } from "react-router-dom";
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../../../context/AuthContext";

const menuItems = [
    { label: "Account Setting", icon: <User size={18} />, path: "/profile" },
    { label: "My Orders", icon: <Truck size={18} />, path: "/my-orders" },
];

export default function SidebarNav() {
    const location = useLocation();
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [csrfToken, setCsrfToken] = useState("");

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
                toast.error("Failed to fetch CSRF token.");
            }
        };
        fetchCsrfToken();
    }, []);

    const handleLogout = () => {
        const token = sessionStorage.getItem("token");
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
                            sessionStorage.clear();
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
                    onClick: () => {}, // No action needed on cancel
                    className: "bg-gray-300 text-black px-4 py-2 rounded-md hover:bg-gray-400 transition",
                },
            ],
        });
    };

    const handleDeleteAccount = () => {
        confirmAlert({
            title: "Delete Account",
            message: "Are you sure you want to permanently delete your account?",
            buttons: [
                {
                    label: "Yes, Delete",
                    onClick: async () => {
                        try {
                            const userId = localStorage.getItem("userId");
                            const response = await fetch(`http://localhost:3000/api/v1/auth/${userId}`, {
                                method: "DELETE",
                                headers: {
                                    "Content-Type": "application/json",
                                    Authorization: `Bearer ${sessionStorage.getItem("token")}`,
                                },
                            });

                            if (response.ok) {
                                toast.success("Account deleted successfully.");
                                localStorage.clear();
                                sessionStorage.clear();
                                navigate("/");
                            } else {
                                toast.error("Failed to delete account.");
                            }
                        } catch (error) {
                            console.error("Error deleting account:", error);
                            toast.error("Something went wrong. Try again.");
                        }
                    },
                    className: "bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-700 transition",
                },
                {
                    label: "Cancel",
                    className: "bg-gray-300 text-black px-4 py-2 rounded-md hover:bg-gray-400 transition",
                },
            ],
        });
    };

    return (
        <>
            <div className="bg-white rounded p-4 w-full h-fit md:w-1/4 space-y-4 border border-gray-300 shadow-lg">
                <h2 className="text-lg font-semibold mb-2 text-black">Profile</h2>
                <div className="space-y-1">
                    {menuItems.map((item) => (
                        <button
                            key={item.label}
                            onClick={() => navigate(item.path)}
                            className={`flex items-center space-x-2 w-full px-2 py-2 rounded text-[16px] ${
                                location.pathname === item.path
                                    ? "text-black border-b border-[#1C69D3]"
                                    : "text-gray-700 hover:text-[#1C69D3] hover:border-b hover:border-[#1C69D3]"
                            }`}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </button>
                    ))}

                    <button
                        onClick={handleLogout}
                        className="flex items-center space-x-2 w-full px-2 py-2 text-[16px] text-gray-700 hover:text-[#1C69D3]"
                    >
                        <LogOut size={18} />
                        <span>Log Out</span>
                    </button>

                    <button
                        onClick={handleDeleteAccount}
                        className="flex items-center space-x-2 w-full px-2 py-2 text-[16px] text-red-500 hover:text-red-700"
                    >
                        <Trash2 size={18} />
                        <span>Delete Account</span>
                    </button>
                </div>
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
            />
        </>
    );
}
