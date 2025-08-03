import axios from 'axios';
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useAuth } from '../../context/AuthContext';

export default function OtpVerification() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { userId, email, rememberMe } = location.state || {};

    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [csrfToken, setCsrfToken] = useState('');
    const inputRefs = useRef([]);

    // Fetch CSRF token on component mount
    useEffect(() => {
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
    }, []);

    const handleChange = (index, value) => {
        if (/^\d?$/.test(value)) {
            const newOtp = [...otp];
            newOtp[index] = value;
            setOtp(newOtp);
            setErrors({ ...errors, otp: '' });

            // Move to next input
            if (value && index < 5) {
                inputRefs.current[index + 1].focus();
            }
        }
    };

    const handleKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1].focus();
        }
    };

    const validate = () => {
        let temp = {};
        const otpString = otp.join('');
        if (otpString.length !== 6) {
            temp.otp = 'Please enter a 6-digit OTP';
        } else if (!/^\d{6}$/.test(otpString)) {
            temp.otp = 'OTP must contain only digits';
        }

        setErrors(temp);
        return Object.keys(temp).length === 0;
    };

    const handleVerify = async (e) => {
        e.preventDefault();

        if (!userId || !email) {
            toast.error('Invalid session. Please try logging in again.');
            navigate('/login');
            return;
        }

        if (!validate()) return;

        setLoading(true);
        try {
            const res = await axios.post(
                'http://localhost:3000/api/v1/auth/verify-otp',
                {
                    userId,
                    otp: otp.join(''),
                },
                {
                    headers: {
                        'X-CSRF-Token': csrfToken,
                    },
                    withCredentials: true,
                }
            );

            const { token, userId: returnedUserId, role } = res.data;

            // Store credentials based on rememberMe
            if (rememberMe) {
                localStorage.setItem('token', token);
                localStorage.setItem('userId', returnedUserId);
                localStorage.setItem('role', role);
            } else {
                sessionStorage.setItem('token', token);
                sessionStorage.setItem('userId', returnedUserId);
                sessionStorage.setItem('role', role);
            }

            // Verify token before redirecting
            try {
                await axios.get('http://localhost:3000/api/v1/auth/me', {
                    headers: { Authorization: `Bearer ${token}` },
                    withCredentials: true,
                });

                login(token, returnedUserId, role);
                toast.success('OTP verified! Logging in...');

                setTimeout(() => {
                    if (role === 'admin') {
                        navigate('/admin/dashboard', { replace: true });
                    } else {
                        navigate('/', { replace: true });
                    }
                }, 1000);
            } catch (err) {
                toast.error('Authentication failed. Please try logging in again.');
                localStorage.removeItem('token');
                sessionStorage.removeItem('token');
                localStorage.removeItem('userId');
                localStorage.removeItem('role');
                navigate('/login');
            }
        } catch (err) {
            const msg = err.response?.data?.message;
            if (msg === 'Invalid or expired OTP') {
                toast.error('Invalid or expired OTP. Please try again or resend OTP.');
            } else {
                toast.error('OTP verification failed. Try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (!userId || !email) {
            toast.error('Invalid session. Please try logging in again.');
            navigate('/login');
            return;
        }

        setResendLoading(true);
        try {
            await axios.post(
                'http://localhost:3000/api/v1/auth/resend-otp',
                { userId, email },
                {
                    headers: {
                        'X-CSRF-Token': csrfToken,
                    },
                    withCredentials: true,
                }
            );
            toast.success('New OTP sent to your email!');
            setOtp(['', '', '', '', '', '']);
        } catch (err) {
            const msg = err.response?.data?.message;
            if (msg === 'Too many OTP requests. Try again later.') {
                toast.error('Too many OTP requests. Please try again later.');
            } else {
                toast.error('Failed to resend OTP. Please try again.');
            }
        } finally {
            setResendLoading(false);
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
                    <h1 className="text-3xl font-semibold text-black text-center">OTP Verification</h1>
                    <p className="text-lg text-gray-600 text-center">
                        Enter OTP sent to <span className="font-medium">{email || 'your email address'}</span>
                    </p>

                    <form onSubmit={handleVerify} className="space-y-6 w-full">
                        {/* OTP Inputs */}
                        <div className="flex justify-between space-x-2">
                            {otp.map((digit, index) => (
                                <input
                                    key={index}
                                    type="text"
                                    maxLength="1"
                                    value={digit}
                                    onChange={(e) => handleChange(index, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(index, e)}
                                    ref={(el) => (inputRefs.current[index] = el)}
                                    className="w-12 h-12 text-center text-[18px] px-2 py-2 bg-white rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] transition"
                                />
                            ))}
                        </div>
                        {errors.otp && <p className="text-red-500 text-sm mt-1 text-center">{errors.otp}</p>}

                        {/* Verify Button */}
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
                            {loading ? 'Verifying...' : 'Verify'}
                        </button>

                        {/* Resend OTP Button */}
                        <button
                            type="button"
                            onClick={handleResendOtp}
                            disabled={resendLoading || !csrfToken}
                            className={`w-full mt-2 py-2 text-[16px] flex justify-center items-center gap-2 rounded-md transition text-[#1C69D3] border border-[#1C69D3] ${
                                resendLoading || !csrfToken ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#1C69D3] hover:text-white'
                            }`}
                        >
                            {resendLoading && (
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
                            )}
                            {resendLoading ? 'Resending...' : 'Resend OTP'}
                        </button>
                    </form>

                    <p className="mt-10 text-sm text-gray-600 text-center">@2025 Gadget Mart</p>
                </div>

                <ToastContainer position="top-right" autoClose={3000} hideProgressBar theme="light" />
            </div>
        </div>
    );
}