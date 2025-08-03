import { useEffect, useRef, useState } from 'react';
import { FaEdit, FaEye, FaEyeSlash } from 'react-icons/fa';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Footer from '../common/customer/Footer';
import Navbar from '../common/customer/Navbar';
import SidebarNav from '../common/customer/SidebarNav';
import defaultProfile from '/src/assets/images/profile.png';
import axios from 'axios';

export default function Profile() {
    const [userData, setUserData] = useState({
        fullName: '',
        phone: '',
        email: '',
        oldPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [profilePic, setProfilePic] = useState('');
    const [fetchError, setFetchError] = useState('');
    const [csrfToken, setCsrfToken] = useState('');
    const fileInputRef = useRef(null);

    useEffect(() => {
        const fetchCsrfToken = async () => {
            try {
                const response = await axios.get('http://localhost:3000/api/v1/auth/csrf-token', {
                    withCredentials: true,
                });
                setCsrfToken(response.data.csrfToken);
            } catch (error) {
                console.error('Error fetching CSRF token:', error);
                toast.error('Error initializing security token.', { containerId: 'profile-toast' });
            }
        };

        fetchCsrfToken();
        fetchUserData();
    }, []);

    const fetchUserData = async () => {
    try {
        const userId = sessionStorage.getItem('userId');
        const token = sessionStorage.getItem('token');
        console.log('Session storage contents:', { userId, token: token ? token.substring(0, 50) + '...' : null });
        if (!userId || !token) {
            console.error('Missing userId or token in sessionStorage');
            toast.error('Please log in to view your profile.', { containerId: 'profile-toast' });
            setFetchError('Please log in to view your profile.');
            setIsLoading(false);
            return;
        }

        console.log('Fetching user data with token:', token.substring(0, 50) + '...');
        const response = await axios.get(`http://localhost:3000/api/v1/auth/me`, {
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            withCredentials: true,
        });

        console.log('User data response:', response.data);
        if (response.data.success && response.data.data) {
            setUserData({
                fullName: `${response.data.data.fname || ''} ${response.data.data.lname || ''}`.trim(),
                phone: response.data.data.phone || '',
                email: response.data.data.email || '',
                oldPassword: '',
                newPassword: '',
                confirmPassword: '',
            });
            setProfilePic(response.data.data.image || '');
        } else {
            console.error('Unexpected response structure:', response.data);
            toast.error('Failed to load profile data.', { containerId: 'profile-toast' });
            setFetchError('Failed to load profile data.');
        }
        setIsLoading(false);
    } catch (error) {
        console.error('Error fetching user data:', error.response?.data || error.message);
        toast.error(error.response?.data?.message || 'Something went wrong while fetching user data.', {
            containerId: 'profile-toast',
        });
        if (error.response?.data?.message === 'Invalid token') {
            toast.error('Session expired. Please log in again.', { containerId: 'profile-toast' });
            sessionStorage.clear();
            setTimeout(() => window.location.href = '/login', 2000);
        }
        setFetchError(error.response?.data?.message || 'Something went wrong while fetching user data.');
        setIsLoading(false);
    }
};

const handleProfilePicChange = async (event) => {
    const file = event.target.files[0];
    if (file) {
        const formData = new FormData();
        formData.append('profilePicture', file);

        try {
            const userId = sessionStorage.getItem('userId');
            const token = sessionStorage.getItem('token');
            console.log('Session storage contents for upload:', { userId, token: token ? token.substring(0, 50) + '...' : null });
            if (!userId || !token || !csrfToken) {
                toast.error('Please log in to upload a profile picture.', { containerId: 'profile-toast' });
                return;
            }

            console.log('Uploading profile picture with token:', token.substring(0, 50) + '...');
            const response = await axios.post(`http://localhost:3000/api/v1/auth/uploadImage`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${token}`,
                    'X-CSRF-Token': csrfToken,
                },
                withCredentials: true,
            });

            console.log('Profile picture upload response:', response.data);
            if (response.data.success) {
                toast.success('Profile picture updated successfully.', { containerId: 'profile-toast' });
                setProfilePic(response.data.data);
                // Refresh user data to confirm database update
                await fetchUserData();
            } else {
                toast.error(response.data.message || 'Failed to upload profile picture.', {
                    containerId: 'profile-toast',
                });
            }
        } catch (error) {
            console.error('Error uploading profile picture:', error.response?.data || error.message);
            toast.error(error.response?.data?.message || 'Something went wrong while uploading profile picture.', {
                containerId: 'profile-toast',
            });
            if (error.response?.data?.message === 'Invalid CSRF token') {
                toast.error('Security token error. Please refresh and try again.', { containerId: 'profile-toast' });
            }
        }
    }
};

    const handleProfileUpdate = async () => {
        const nameParts = userData.fullName.trim().split(' ');
        if (nameParts.length < 2 || !nameParts[0] || !nameParts[1]) {
            toast.error('Please provide both first and last name.', { containerId: 'profile-toast' });
            return;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(userData.email)) {
            toast.error('Please provide a valid email address.', { containerId: 'profile-toast' });
            return;
        }
        const phoneRegex = /^\+?\d{10,15}$/;
        if (userData.phone && !phoneRegex.test(userData.phone)) {
            toast.error('Phone number must be 10-15 digits, optionally starting with +.', {
                containerId: 'profile-toast',
            });
            return;
        }

        setIsLoading(true);
        const userId = sessionStorage.getItem('userId');
        const token = sessionStorage.getItem('token');
        console.log('Session storage contents for profile update:', { userId, token: token ? token.substring(0, 50) + '...' : null });
        if (!userId || !token || !csrfToken) {
            toast.error('Please log in to update your profile.', { containerId: 'profile-toast' });
            setIsLoading(false);
            return;
        }

        const updatedData = {
            fname: nameParts[0],
            lname: nameParts.slice(1).join(' '),
            phone: userData.phone,
            email: userData.email,
        };

        try {
            console.log('Updating profile with token:', token.substring(0, 50) + '...');
            const response = await axios.put(`http://localhost:3000/api/v1/auth/update/${userId}`, updatedData, {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                    'X-CSRF-Token': csrfToken,
                },
                withCredentials: true,
            });

            console.log('Profile update full response:', {
                status: response.status,
                data: response.data,
            });
            // Handle success based on status code or response content
            if (response.status === 200 || response.data.success) {
    alert(response.data.message || 'Profile updated successfully!');
    // Optionally refresh user data
    await fetchUserData();
} else {
    console.warn('Unexpected profile update response:', response.data);
    alert(response.data.message || 'Profile updated successfully!');
}

            setIsLoading(false);
        } catch (error) {
            console.error('Error updating profile:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status,
            });
            toast.error(error.response?.data?.message || 'Something went wrong while updating profile.', {
                containerId: 'profile-toast',
            });
            if (error.response?.data?.message === 'Invalid CSRF token') {
                toast.error('Security token error. Please refresh and try again.', { containerId: 'profile-toast' });
            }
            setIsLoading(false);
        }
    };

    const handlePasswordChange = async () => {
        const oldPassword = userData.oldPassword.trim();
        const newPassword = userData.newPassword.trim();
        const confirmPassword = userData.confirmPassword.trim();

        console.log('Password inputs:', { oldPassword, newPassword, confirmPassword });

        if (newPassword.length < 8) {
            setErrorMessage('New password must be at least 8 characters.');
            
            return;
        }
        const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,128}$/;
        if (!passwordRegex.test(newPassword)) {
            setErrorMessage(
                'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
            );
            
            return;
        }
        if (newPassword !== confirmPassword) {
            setErrorMessage('Passwords do not match.');

            return;
        }
        if (!oldPassword) {
            setErrorMessage('Please provide your current password.');
            
            return;
        }
        if (newPassword === oldPassword) {
            setErrorMessage('New password cannot be the same as the old password.');
            
            return;
        }

        setErrorMessage('');
        setIsLoading(true);
        const userId = sessionStorage.getItem('userId');
        const token = sessionStorage.getItem('token');
        console.log('Session storage contents for password change:', { userId, token: token ? token.substring(0, 50) + '...' : null });
        if (!userId || !token || !csrfToken) {
            toast.error('Please log in to update your password.', { containerId: 'profile-toast' });
            setIsLoading(false);
            return;
        }

        const passwordData = {
            oldPassword,
            newPassword,
            confirmNewPassword: confirmPassword,
        };

        try {
            console.log('Sending password update request:', passwordData);
            const response = await axios.put(`http://localhost:3000/api/v1/auth/updatePassword/${userId}`, passwordData, {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                    'X-CSRF-Token': csrfToken,
                },
                withCredentials: true,
            });

            console.log('Password change full response:', {
                status: response.status,
                data: response.data,
            });
            // Handle success based on status code or response content
            if (response.status === 200 || response.data.success) {
                toast.success(response.data.message || 'Password updated successfully!', { containerId: 'profile-toast' });
                setUserData((prev) => ({
                    ...prev,
                    oldPassword: '',
                    newPassword: '',
                    confirmPassword: '',
                }));
            } else {
                console.warn('Unexpected password update response:', response.data);
                toast.error(response.data.message || 'Failed to update password.', { containerId: 'profile-toast' });
            }
            setIsLoading(false);
        } catch (error) {
            console.error('Error updating password:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status,
            });
            toast.error(error.response?.data?.message || 'Something went wrong while updating password.', {
                containerId: 'profile-toast',
            });
            if (error.response?.data?.message === 'Invalid CSRF token') {
                
            } else if (error.response?.data?.message === 'Incorrect old password') {
                setErrorMessage('Incorrect old password.');
                
            } else if (error.response?.data?.message === 'Password not set for this account. Please reset your password.') {
                setErrorMessage('Password not set for this account. Please reset your password.');
                
                setTimeout(() => window.location.href = '/forgot-password', 2000);
            }
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <div className="text-black text-lg">Loading...</div>
            </div>
        );
    }

    return (
        <>
            <Navbar />
            <div className="min-h-screen bg-gray-100 text-black font-inter px-6 md:px-10 py-10 flex flex-col md:flex-row gap-10">
                <SidebarNav />
                <div className="bg-white rounded p-6 w-full md:w-3/4 space-y-8 border border-gray-300 shadow-lg">
                    <div className="flex justify-center mb-4">
                        <div className="relative">
                            <div className="w-28 h-28 rounded-full overflow-hidden border border-gray-300">
                                <img
                                    src={
                                        profilePic
                                            ? `http://localhost:3000/uploads/${profilePic}`
                                            : defaultProfile
                                    }
                                    alt="Profile"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <button
                                onClick={() => fileInputRef.current.click()}
                                className="absolute bottom-0 right-0 p-2 bg-[#1C69D3] hover:bg-[#1557B0] text-white rounded-full transition-colors duration-200"
                            >
                                <FaEdit />
                            </button>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleProfilePicChange}
                                ref={fileInputRef}
                                style={{ display: 'none' }}
                            />
                        </div>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-4 text-black">Profile Information</h2>
                        <p className="text-gray-700 mb-4 text-sm">Your current profile details are shown below. Update as needed.</p>
                        {fetchError ? (
                            <p className="text-red-600 text-sm mb-4">{fetchError}</p>
                        ) : (
                            <form className="space-y-4">
                                <div>
                                    <label className="block text-gray-700 text-sm font-medium mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        placeholder="Enter full name"
                                        value={userData.fullName}
                                        onChange={(e) => setUserData((prev) => ({ ...prev, fullName: e.target.value.trim() }))}
                                        className="w-full p-3 rounded bg-gray-100 border border-gray-300 text-black placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#1C69D3]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-gray-700 text-sm font-medium mb-1">Phone Number</label>
                                    <input
                                        type="text"
                                        placeholder="Enter phone number"
                                        value={userData.phone}
                                        onChange={(e) => setUserData((prev) => ({ ...prev, phone: e.target.value.trim() }))}
                                        className="w-full p-3 rounded bg-gray-100 border border-gray-300 text-black placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#1C69D3]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-gray-700 text-sm font-medium mb-1">Email Address</label>
                                    <input
                                        type="email"
                                        placeholder="Enter email address"
                                        value={userData.email}
                                        onChange={(e) => setUserData((prev) => ({ ...prev, email: e.target.value.trim() }))}
                                        className="w-full p-3 rounded bg-gray-100 border border-gray-300 text-black placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#1C69D3]"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={handleProfileUpdate}
                                    className="bg-[#1C69D3] hover:bg-[#1557B0] text-white py-2 rounded transition-colors duration-200"
                                    style={{ width: '160px', fontSize: '18px' }}
                                >
                                    Update Profile
                                </button>
                            </form>
                        )}
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-4 text-black">Change Password</h2>
                        <p className="text-gray-700 mb-4 text-sm">Update your password securely.</p>
                        <form className="space-y-4">
                            <div className="relative">
                                <input
                                    type={showOldPassword ? 'text' : 'password'}
                                    placeholder="Current Password"
                                    value={userData.oldPassword}
                                    onChange={(e) => setUserData((prev) => ({ ...prev, oldPassword: e.target.value }))}
                                    className="w-full p-3 rounded bg-gray-100 border border-gray-300 text-black placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] pr-10"
                                />
                                <div
                                    className="absolute right-3 top-3.5 cursor-pointer text-gray-700"
                                    onClick={() => setShowOldPassword(!showOldPassword)}
                                >
                                    {showOldPassword ? <FaEyeSlash /> : <FaEye />}
                                </div>
                            </div>

                            <div className="relative">
                                <input
                                    type={showNewPassword ? 'text' : 'password'}
                                    placeholder="New Password"
                                    value={userData.newPassword}
                                    onChange={(e) => setUserData((prev) => ({ ...prev, newPassword: e.target.value }))}
                                    className="w-full p-3 rounded bg-gray-100 border border-gray-300 text-black placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] pr-10"
                                />
                                <div
                                    className="absolute right-3 top-3.5 cursor-pointer text-gray-700"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                >
                                    {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                                </div>
                            </div>

                            <div className="relative">
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    placeholder="Confirm New Password"
                                    value={userData.confirmPassword}
                                    onChange={(e) => setUserData((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                                    className="w-full p-3 rounded bg-gray-100 border border-gray-300 text-black placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] pr-10"
                                />
                                <div
                                    className="absolute right-3 top-3.5 cursor-pointer text-gray-700"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                >
                                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                                </div>
                                {errorMessage && <p className="text-red-600 text-sm mt-1">{errorMessage}</p>}
                            </div>

                            <button
                                type="button"
                                onClick={handlePasswordChange}
                                className="bg-[#1C69D3] hover:bg-[#1557B0] text-white py-2 rounded transition-colors duration-200"
                                style={{ width: '160px', fontSize: '18px' }}
                            >
                                Change Password
                                </button>
                        </form>
                    </div>
                </div>
                <ToastContainer
                    position="top-right"
                    autoClose={5000}
                    hideProgressBar
                    newestOnTop={false}
                    closeOnClick
                    rtl={false}
                    pauseOnFocusLoss
                    draggable
                    pauseOnHover
                    theme="light"
                    toastClassName="z-[9999]"
                    containerId="profile-toast"
                />
            </div>
            <Footer />
        </>
    );
}
