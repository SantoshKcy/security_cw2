import axios from "axios";
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function EmailVerifyHandler() {
    const { token } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        const verifyEmail = async () => {
            try {
                const response = await axios.get(`http://localhost:3000/api/v1/auth/verify-email/${token}`, {
                    withCredentials: true,
                });
                setSuccess(true);
                toast.success(response.data.message || "Email verified successfully! Redirecting to login...");
                setTimeout(() => navigate("/login"), 5000);
            } catch (err) {
                const errorMessage = err.response?.data?.message || "Verification failed or token expired.";
                setError(errorMessage);
                
                setTimeout(() => navigate("/login"), 3000);
            } finally {
                setLoading(false);
            }
        };

        if (token) verifyEmail();
    }, [token, navigate]);

    return (
        <div className="flex min-h-screen bg-gray-100 text-black font-inter justify-center items-center px-4 sm:px-6 lg:px-8 py-8 relative">
            {/* Logo in Top-Left */}
            <div className="absolute top-5 left-5">
                <Link to="/" className="flex items-center space-x-2">
                    <img
                        src="/src/assets/images/no-bg-logo-1.png"
                        alt="Gadget Mart Logo"
                        className="w-12 h-12 object-contain"
                    />
                    <span className="text-black text-xl font-semibold tracking-wide">
                        Gadget Mart
                    </span>
                </Link>
            </div>

            {/* Centered Content */}
            <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-lg shadow-md text-center">
                <h1 className="text-3xl font-semibold text-black">Email Verification</h1>
                {loading ? (
                    <div className="flex justify-center items-center space-x-2">
                        <svg
                            className="animate-spin h-5 w-5 text-[#1C69D3]"
                            viewBox="0 0 24 24"
                        >
                            <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                                fill="none"
                            ></circle>
                            <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                            ></path>
                        </svg>
                        <p className="text-lg text-gray-600">Verifying your email, please wait...</p>
                    </div>
                ) : success ? (
                    <p className="text-lg text-gray-600">
                        Your email has been verified successfully! Redirecting to login...
                    </p>
                ) : (
                    <p className="text-lg text-red-500">{error}</p>
                )}
                <p className="mt-10 text-sm text-gray-600">@2025 Gadget Mart</p>
            </div>

            <ToastContainer position="top-right" theme="light" autoClose={3000} hideProgressBar />
        </div>
    );
}
