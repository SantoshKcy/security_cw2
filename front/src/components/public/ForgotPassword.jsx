import axios from 'axios';
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Eye, EyeOff } from 'lucide-react';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState('email'); // 'email', 'otp', 'reset'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [userId, setUserId] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [csrfToken, setCsrfToken] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Fetch CSRF token on component mount
  useEffect(() => {
    const fetchCsrfToken = async () => {
      try {
        const response = await axios.get('http://localhost:3000/api/v1/auth/csrf-token', {
          withCredentials: true,
        });
        setCsrfToken(response.data.csrfToken);
      } catch (err) {
        console.error('Failed to fetch CSRF token:', err);
        toast.error('Failed to initialize form. Please try again.', { containerId: 'forgot-password-toast' });
      }
    };
    fetchCsrfToken();
  }, []);

  const validatePassword = (password) => {
    const minLength = password.length >= 8 && password.length <= 128;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (!minLength) return 'Password must be at least 8 characters';
    if (!hasUpperCase) return 'Password must contain at least one uppercase letter';
    if (!hasLowerCase) return 'Password must contain at least one lowercase letter';
    if (!hasNumber) return 'Password must contain at least one number';
    if (!hasSpecialChar) return 'Password must contain at least one special character';
    return '';
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Email is required');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        'http://localhost:3000/api/v1/auth/forgot-password',
        { email: email.trim().toLowerCase() },
        {
          headers: { 'X-CSRF-Token': csrfToken },
          withCredentials: true,
        }
      );

      setUserId(response.data.userId);
      setStep('otp');
      toast.success('OTP sent to your email', { containerId: 'forgot-password-toast' });
      setEmail('');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send OTP';
      setError(msg);
      toast.error(msg, { containerId: 'forgot-password-toast' });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!otp.trim()) {
      setError('OTP is required');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        'http://localhost:3000/api/v1/auth/verify-forgot-password-otp',
        { userId, otp },
        {
          headers: { 'X-CSRF-Token': csrfToken },
          withCredentials: true,
        }
      );

      setResetToken(response.data.resetToken);
      setStep('reset');
      toast.success('OTP verified. Please set your new password.', { containerId: 'forgot-password-toast' });
      setOtp('');
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired OTP';
      setError(msg);
      toast.error(msg, { containerId: 'forgot-password-toast' });
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!newPassword || !confirmPassword) {
      setError('Both password fields are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    setLoading(true);

    try {
      await axios.post(
        `http://localhost:3000/api/v1/auth/reset-password/${resetToken}`,
        { password: newPassword, confirmPassword },
        {
          headers: { 'X-CSRF-Token': csrfToken },
          withCredentials: true,
        }
      );

      toast.success('Password reset successful. You can now log in.', { containerId: 'forgot-password-toast' });
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to reset password';
      setError(msg);
      toast.error(msg, { containerId: 'forgot-password-toast' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 font-inter flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        {/* Form Card */}
        <div className="bg-white rounded-xl shadow-md p-6 space-y-6">
          <h1 className="text-3xl font-bold text-black text-center">Forgot Password</h1>
          <p className="text-gray-700 text-center">
            {step === 'email' && 'Enter your registered email address to receive a 6-digit OTP.'}
            {step === 'otp' && 'Enter the 6-digit OTP sent to your email.'}
            {step === 'reset' && 'Set your new password.'}
          </p>

          {step === 'email' && (
            <form onSubmit={handleEmailSubmit} className="space-y-6">
              <div>
                <label className="block text-lg font-medium text-black mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1C69D3] text-black"
                  placeholder="Enter your email"
                />
                {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
              </div>
              <button
                type="submit"
                disabled={loading || !csrfToken}
                className={`w-full py-2 text-lg font-medium rounded-md transition ${
                  loading || !csrfToken ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#1C69D3] hover:bg-[#1557B0] text-white'
                }`}
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Sending...
                  </div>
                ) : (
                  'Send OTP'
                )}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleOtpSubmit} className="space-y-6">
              <div>
                <label className="block text-lg font-medium text-black mb-1">OTP</label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full px-4 py-2 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1C69D3] text-black"
                  placeholder="Enter 6-digit OTP"
                  maxLength="6"
                />
                {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
              </div>
              <button
                type="submit"
                disabled={loading || !csrfToken}
                className={`w-full py-2 text-lg font-medium rounded-md transition ${
                  loading || !csrfToken ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#1C69D3] hover:bg-[#1557B0] text-white'
                }`}
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Verifying...
                  </div>
                ) : (
                  'Verify OTP'
                )}
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-6">
              <div className="relative">
                <label className="block text-lg font-medium text-black mb-1">New Password</label>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1C69D3] text-black pr-10"
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 mt-6"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-500" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-500" />
                  )}
                </button>
              </div>
              <div className="relative">
                <label className="block text-lg font-medium text-black mb-1">Confirm Password</label>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1C69D3] text-black pr-10"
                  placeholder="Confirm new password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 mt-6"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-500" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-500" />
                  )}
                </button>
                {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
              </div>
              <button
                type="submit"
                disabled={loading || !csrfToken}
                className={`w-full py-2 text-lg font-medium rounded-md transition ${
                  loading || !csrfToken ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#1C69D3] hover:bg-[#1557B0] text-white'
                }`}
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Resetting...
                  </div>
                ) : (
                  'Reset Password'
                )}
              </button>
            </form>
          )}

          <p className="text-center text-gray-700">
            Remember your password?{' '}
            <Link to="/login" className="text-[#1C69D3] hover:text-[#1557B0] font-medium">
              Back to Login
            </Link>
          </p>
        </div>

        <p className="text-center text-sm text-gray-600">@2025 Gadget Mart</p>
      </div>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar
        theme="light"
        containerId="forgot-password-toast"
      />
    </div>
  );
}
