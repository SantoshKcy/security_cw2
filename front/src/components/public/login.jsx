import axios from 'axios';
import { Eye, EyeOff } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ReCAPTCHA from 'react-google-recaptcha';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
    const { login, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({ email: '', password: '', recaptchaToken: '' });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [csrfToken, setCsrfToken] = useState('');
    const [rememberMe, setRememberMe] = useState(false);

    // Fetch CSRF token and check for stored credentials on component mount
    useEffect(() => {
        // Auto-login if credentials exist
        const storedToken = localStorage.getItem('token') || sessionStorage.getItem('token');
        const storedUserId = localStorage.getItem('userId') || sessionStorage.getItem('userId');
        const storedRole = localStorage.getItem('role') || sessionStorage.getItem('role');

        if (storedToken && storedUserId && storedRole && !isAuthenticated) {
            // Validate token with backend
            axios.get('http://localhost:3000/api/v1/customers/me', {
                headers: { Authorization: `Bearer ${storedToken}` },
                withCredentials: true,
            })
                .then(() => {
                    login(storedToken, storedUserId, storedRole);
                    toast.success('Auto-logged in from saved credentials');
                    if (storedRole === 'admin') {
                        navigate('/admin/dashboard', { replace: true });
                    } else {
                        navigate('/', { replace: true });
                    }
                })
                .catch(() => {
                    localStorage.removeItem('token');
                    sessionStorage.removeItem('token');
                    localStorage.removeItem('userId');
                    localStorage.removeItem('role');
                    toast.error('Saved session expired. Please log in again.');
                });
        }

        // Fetch CSRF token
        const fetchCsrfToken = async () => {
            try {
                const response = await axios.get('http://localhost:3000/api/v1/auth/csrf-token', {
                    withCredentials: true,
                });
                setCsrfToken(response.data.csrfToken);
            } catch (error) {
                console.error('CSRF Token Error:', error);
                toast.error('Failed to fetch CSRF token');
            }
        };
        fetchCsrfToken();
    }, [login, isAuthenticated, navigate]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setErrors({ ...errors, [e.target.name]: '' });
    };

    const handleRecaptchaChange = (token) => {
        setFormData({ ...formData, recaptchaToken: token });
        setErrors({ ...errors, recaptchaToken: '' });
    };

    const handleRememberMeChange = (e) => {
        setRememberMe(e.target.checked);
    };

    const validate = () => {
        let temp = {};
        if (!formData.email.trim()) {
            temp.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            temp.email = 'Enter a valid email';
        }

        if (!formData.password) {
            temp.password = 'Password is required';
        }

        if (!formData.recaptchaToken) {
            temp.recaptchaToken = 'Please complete the reCAPTCHA';
        }

        setErrors(temp);
        return Object.keys(temp).length === 0;
    };

    const handleLogin = async (e) => {
        e.preventDefault();

        if (!validate()) return;

        setLoading(true);
        try {
            const res = await axios.post(
                'http://localhost:3000/api/v1/auth/login',
                {
                    email: formData.email.trim().toLowerCase(),
                    password: formData.password,
                    recaptchaToken: formData.recaptchaToken,
                },
                {
                    headers: {
                        'X-CSRF-Token': csrfToken,
                    },
                    withCredentials: true,
                }
            );

            toast.success('OTP sent to your email!');
            navigate('/verify-otp', { state: { userId: res.data.userId, email: formData.email, rememberMe } });
        } catch (err) {
            const msg = err.response?.data?.message;
            if (msg === 'Please verify your email before logging in') {
                toast.error('Please verify your email before logging in');
            } else if (msg === 'Invalid credentials') {
                toast.error('Invalid email or password');
            } else if (msg.includes('reCAPTCHA')) {
                toast.error(msg);
            } else if (msg.includes('Account is locked')) {
                toast.error('Too many attempts. Try after 15 minutes.');
            } else {
                toast.error('Too many attempts. Try after 15 minutes.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 text-black font-inter flex flex-col items-center">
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

            {/* Centered Form */}
            <div className="flex flex-col justify-center items-center min-h-screen px-4 sm:px-8 w-full max-w-md">
                <div className="w-full space-y-6 bg-white p-8 rounded-lg shadow-md">
                    <h1 className="text-3xl font-semibold text-black text-center">Login</h1>

                    <form onSubmit={handleLogin} className="space-y-6 w-full">
                        {/* Email */}
                        <div>
                            <label className="block text-black text-lg font-medium mb-1">Email</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                className="w-full text-[18px] px-4 py-2 bg-white rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] transition"
                                placeholder="Enter your email"
                            />
                            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                        </div>

                        {/* Password */}
                        <div>
                            <label className="block text-black text-lg font-medium mb-1">Password</label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="w-full text-[18px] px-4 py-2 bg-white rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] transition"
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
                            {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
                        </div>

                        {/* reCAPTCHA */}
                        <div className="flex justify-center">
                            <ReCAPTCHA
                                sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                                onChange={handleRecaptchaChange}
                                theme="light"
                            />
                        </div>
                        {errors.recaptchaToken && <p className="text-red-500 text-sm mt-1 text-center">{errors.recaptchaToken}</p>}

                        {/* Remember + Forgot */}
                        <div className="flex justify-between items-center text-[16px] mt-2">
                            <label className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={handleRememberMeChange}
                                    className="h-5 w-5 text-[#1C69D3] border-gray-300 rounded focus:ring-[#1C69D3] transition"
                                />
                                <span className="text-gray-600">Remember Me</span>
                            </label>
                            <Link to="/forgot-password" className="text-[#1C69D3] hover:underline">
                                Forgot password?
                            </Link>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={loading || !csrfToken}
                            className={`w-full mt-4 py-2 text-[18px] flex justify-center items-center gap-2 rounded-md transition text-white ${
                                loading || !csrfToken ? 'bg-[#1C69D3] cursor-not-allowed opacity-50' : 'bg-[#1C69D3] hover:bg-[#1557B0]'
                            }`}
                        >
                            {loading && (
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
                            )}
                            {loading ? 'Logging in...' : 'Login'}
                        </button>

                        {/* Sign up link */}
                        <p className="text-[16px] text-center mt-4 text-gray-600">
                            Don’t have an account?{' '}
                            <Link to="/register-step1" className="text-[#1C69D3] hover:underline">
                                Sign Up
                            </Link>
                        </p>
                    </form>

                    <p className="mt-10 text-sm text-gray-600 text-center">@2025 Gadget Mart</p>
                </div>

                <ToastContainer position="top-right" autoClose={3000} hideProgressBar theme="light" />
            </div>
        </div>
    );
}