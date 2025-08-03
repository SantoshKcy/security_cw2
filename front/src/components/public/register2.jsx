import axios from "axios";
import { Eye, EyeOff } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ReCAPTCHA from "react-google-recaptcha";
import zxcvbn from "zxcvbn";
import { useAuth } from '../../context/AuthContext';

export default function CreateAccountStep2() {
    const location = useLocation();
    const navigate = useNavigate();
    const { fname, lname } = location.state || {};
    const { login } = useAuth();

    if (!fname || !lname) {
        navigate("/register-step1");
    }

    const [formData, setFormData] = useState({
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
        termsAccepted: false,
        recaptchaToken: "",
    });

    const [csrfToken, setCsrfToken] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [passwordStrength, setPasswordStrength] = useState({
        score: 0,
        hasLength: false,
        hasUppercase: false,
        hasLowercase: false,
        hasNumber: false,
        hasSpecial: false,
    });

    useEffect(() => {
        const fetchCsrfToken = async () => {
            try {
                const response = await axios.get("http://localhost:3000/api/v1/auth/csrf-token", {
                    withCredentials: true,
                });
                setCsrfToken(response.data.csrfToken);
            } catch (error) {
                toast.error("Failed to fetch CSRF token. Please try again.");
            }
        };
        fetchCsrfToken();
    }, []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
        setErrors((prev) => ({ ...prev, [name]: "" }));

        if (name === "password") {
            const result = zxcvbn(value);
            setPasswordStrength({
                score: result.score,
                hasLength: value.length >= 8,
                hasUppercase: /[A-Z]/.test(value),
                hasLowercase: /[a-z]/.test(value),
                hasNumber: /[0-9]/.test(value),
                hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(value),
            });
        }
    };

    const handleRecaptchaChange = (token) => {
        setFormData((prev) => ({ ...prev, recaptchaToken: token }));
        setErrors((prev) => ({ ...prev, recaptchaToken: "" }));
    };

    const validateForm = () => {
        let newErrors = {};

        if (!formData.email.trim()) {
            newErrors.email = "Email is required.";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Enter a valid email address.";
        }

        if (!formData.phone.trim()) {
            newErrors.phone = "Phone number is required.";
        } else if (!/^\+?\d{10,15}$/.test(formData.phone)) {
            newErrors.phone = "Phone number must be 10-15 digits.";
        }

        if (!formData.password) {
            newErrors.password = "Password is required.";
        } else if (formData.password.length < 8) {
            newErrors.password = "Password must be at least 8 characters.";
        } else if (!/[A-Z]/.test(formData.password)) {
            newErrors.password = "Password must contain at least one uppercase letter.";
        } else if (!/[a-z]/.test(formData.password)) {
            newErrors.password = "Password must contain at least one lowercase letter.";
        } else if (!/[0-9]/.test(formData.password)) {
            newErrors.password = "Password must contain at least one number.";
        } else if (!/[!@#$%^&*(),.?":{}|<>]/.test(formData.password)) {
            newErrors.password = "Password must contain at least one special character.";
        }

        if (!formData.confirmPassword) {
            newErrors.confirmPassword = "Confirm password is required.";
        } else if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = "Passwords do not match.";
        }

        if (!formData.termsAccepted) {
            newErrors.termsAccepted = "You must accept the Terms and Conditions.";
        }

        if (!formData.recaptchaToken) {
            newErrors.recaptchaToken = "Please complete the reCAPTCHA.";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        setLoading(true);

        try {
            const payload = {
                fname,
                lname,
                email: formData.email.trim().toLowerCase(),
                phone: formData.phone,
                password: formData.password,
                confirmPassword: formData.confirmPassword,
                termsAccepted: formData.termsAccepted,
                recaptchaToken: formData.recaptchaToken,
            };

            const response = await axios.post(
                "http://localhost:3000/api/v1/auth/register",
                payload,
                {
                    headers: {
                        "Content-Type": "application/json",
                        "X-CSRF-Token": csrfToken,
                    },
                    withCredentials: true,
                }
            );

            sessionStorage.setItem('userId', response.data.userId);
            toast.success(response.data.message || "Account created successfully! Please check your email to verify your account.");
            setTimeout(() => navigate("/verify-email", { state: { email: formData.email } }), 2000);
        } catch (error) {
            if (error.response?.data?.errors) {
                const serverErrors = error.response.data.errors.reduce((acc, err) => {
                    acc[err.path] = err.msg;
                    return acc;
                }, {});
                setErrors(serverErrors);
            } else if (error.response?.data?.message) {
                toast.error(error.response.data.message);
            } else {
                toast.error("Registration failed. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-gray-100 text-black font-inter justify-center items-center px-4 sm:px-6 lg:px-8 py-8 relative">
            {/* Logo */}
            <div className="absolute top-6 left-6 flex items-center space-x-3 z-10">
                <Link to="/" className="flex items-center space-x-3">
                    <img
                        src="src/assets/images/no-bg-logo-1.png"
                        alt="Gadget Mart Logo"
                        className="w-12 h-12 object-contain"
                    />
                    <span className="text-black text-xl font-semibold tracking-wide">
                        Gadget Mart
                    </span>
                </Link>
            </div>

            {/* Form Section */}
            <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-lg shadow-md">
                <div className="space-y-3 text-center">
                    <p className="text-lg text-gray-600">Step 2 of 3</p>
                    <h1 className="text-4xl font-bold tracking-tight">Create Account</h1>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                    <div>
                        <label htmlFor="email" className="block text-lg font-medium mb-1">Email</label>
                        <input
                            id="email"
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            className="w-full px-4 py-3 bg-white rounded-lg text-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] transition"
                            placeholder="Enter your email"
                        />
                        {errors.email && (
                            <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="phone" className="block text-lg font-medium mb-1">Phone</label>
                        <input
                            id="phone"
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            className="w-full px-4 py-3 bg-white rounded-lg text-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] transition"
                            placeholder="Enter your phone"
                        />
                        {errors.phone && (
                            <p className="text-red-500 text-sm mt-1">{errors.phone}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-lg font-medium mb-1">Password</label>
                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                className="w-full px-4 py-3 bg-white rounded-lg text-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] transition"
                                placeholder="Enter your password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#1C69D3] transition"
                                tabIndex={-1}
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="text-red-500 text-sm mt-1">{errors.password}</p>
                        )}
                        {/* Password Strength Indicator */}
                        <div className="mt-2">
                            <div className="flex items-center space-x-2">
                                <div className="w-full bg-gray-300 rounded-full h-2">
                                    <div
                                        className={`h-2 rounded-full transition-all duration-300 ${
                                            passwordStrength.score === 0 ? "w-0" :
                                            passwordStrength.score === 1 ? "w-1/4 bg-red-500" :
                                            passwordStrength.score === 2 ? "w-2/4 bg-yellow-500" :
                                            passwordStrength.score === 3 ? "w-3/4 bg-blue-500" :
                                            "w-full bg-green-500"
                                        }`}
                                    ></div>
                                </div>
                                <span className="text-sm text-gray-600">
                                    {passwordStrength.score === 0 ? "Weak" :
                                     passwordStrength.score === 1 ? "Weak" :
                                     passwordStrength.score === 2 ? "Fair" :
                                     passwordStrength.score === 3 ? "Good" :
                                     "Strong"}
                                </span>
                            </div>
                            <ul className="text-sm text-red-400 mt-2 space-y-1">
  <li className={passwordStrength.hasLength ? "text-green-500" : ""}>
    {passwordStrength.hasLength ? "✅" : <span className="inline-block w-4 h-4 mr-1 border border-gray-300 bg-white align-middle rounded-sm"></span>} 
    Minimum 8 characters
  </li>
  <li className={passwordStrength.hasUppercase ? "text-green-500" : ""}>
    {passwordStrength.hasUppercase ? "✅" : <span className="inline-block w-4 h-4 mr-1 border border-gray-300 bg-white align-middle rounded-sm"></span>} 
    Contains an uppercase letter (A–Z)
  </li>
  <li className={passwordStrength.hasLowercase ? "text-green-500" : ""}>
    {passwordStrength.hasLowercase ? "✅" : <span className="inline-block w-4 h-4 mr-1 border border-gray-300 bg-white align-middle rounded-sm"></span>} 
    Contains a lowercase letter (a–z)
  </li>
  <li className={passwordStrength.hasNumber ? "text-green-500" : ""}>
    {passwordStrength.hasNumber ? "✅" : <span className="inline-block w-4 h-4 mr-1 border border-gray-300 bg-white align-middle rounded-sm"></span>} 
    Contains a number (0–9)
  </li>
  <li className={passwordStrength.hasSpecial ? "text-green-500" : ""}>
    {passwordStrength.hasSpecial ? "✅" : <span className="inline-block w-4 h-4 mr-1 border border-gray-300 bg-white align-middle rounded-sm"></span>} 
    Contains a special character (@, #, $, etc.)
  </li>
</ul>

                        </div>
                    </div>

                    <div>
                        <label htmlFor="confirmPassword" className="block text-lg font-medium mb-1">Confirm Password</label>
                        <div className="relative">
                            <input
                                id="confirmPassword"
                                type={showConfirm ? "text" : "password"}
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                className="w-full px-4 py-3 bg-white rounded-lg text-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] transition"
                                placeholder="Re-enter password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirm(!showConfirm)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#1C69D3] transition"
                                tabIndex={-1}
                            >
                                {showConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        {errors.confirmPassword && (
                            <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>
                        )}
                    </div>

                    <div className="flex items-center space-x-3">
                        <input
                            id="termsAccepted"
                            type="checkbox"
                            name="termsAccepted"
                            checked={formData.termsAccepted}
                            onChange={handleChange}
                            className="h-5 w-5 text-[#1C69D3] bg-white border-gray-300 rounded focus:ring-[#1C69D3] transition"
                        />
                        <label htmlFor="termsAccepted" className="text-base text-gray-600">
                            I agree to the{" "}
                            <Link to="/terms-and-conditions" className="text-[#1C69D3] hover:underline">
                                Terms and Conditions
                            </Link>
                        </label>
                    </div>
                    {errors.termsAccepted && (
                        <p className="text-red-500 text-sm mt-1">{errors.termsAccepted}</p>
                    )}

                    <div className="flex justify-center">
                        <ReCAPTCHA
                            sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                            onChange={handleRecaptchaChange}
                            theme="light"
                        />
                    </div>
                    {errors.recaptchaToken && (
                        <p className="text-red-500 text-sm mt-1 text-center">{errors.recaptchaToken}</p>
                    )}

                    <button
                        type="submit"
                        disabled={loading || !csrfToken}
                        className={`w-full py-3 text-lg font-semibold rounded-lg transition text-white ${
                            loading || !csrfToken
                                ? "bg-[#1C69D3] cursor-not-allowed opacity-50"
                                : "bg-[#1C69D3] hover:bg-[#1557B0]"
                        }`}
                    >
                        {loading ? (
                            <div className="flex justify-center items-center space-x-2">
                                <svg
                                    className="animate-spin h-5 w-5 text-white"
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
                                <span>Loading...</span>
                            </div>
                        ) : (
                            "Create Account"
                        )}
                    </button>
                </form>

                <p className="mt-10 text-sm text-gray-600 text-center">@2025 Gadget Mart</p>
            </div>

            <ToastContainer position="top-right" autoClose={3000} hideProgressBar theme="light" />
        </div>
    );
}
