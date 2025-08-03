import { useEffect, useRef, useState } from 'react';
import { FaCog, FaEdit, FaEye, FaEyeSlash } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import defaultProfile from '/src/assets/images/profile.png';

const Settings = () => {
  const [userData, setUserData] = useState({
    fullName: '',
    phone: '',
    email: '',
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [profilePic, setProfilePic] = useState('');
  const [csrfToken, setCsrfToken] = useState('');
  const fileInputRef = useRef(null);

  // Fetch CSRF token on mount
  useEffect(() => {
    const fetchCsrfToken = async () => {
      try {
        const response = await fetch('http://localhost:3000/api/v1/auth/csrf-token', {
          method: 'GET',
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          setCsrfToken(data.csrfToken);
        } else {
          throw new Error('Failed to fetch CSRF token');
        }
      } catch (error) {
        console.error('Error fetching CSRF token:', error);
        toast.error('Failed to initialize settings. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'settings-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch user data
  useEffect(() => {
    if (csrfToken) {
      fetchUserData();
    }
  }, [csrfToken]);

  const fetchUserData = async () => {
    try {
      const userId = sessionStorage.getItem('userId');
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      const response = await fetch(`http://localhost:3000/api/v1/auth/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setUserData({
          fullName: `${data.data.fname} ${data.data.lname}` || '',
          phone: data.data.phone || '',
          email: data.data.email || '',
          oldPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
        setProfilePic(data.data.image || '');
      } else {
        throw new Error('Failed to fetch user data');
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      toast.error(error.message === 'CSRF token not available' ? 'Initializing settings... Please wait.' : 'Failed to load user data.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'settings-toast',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfilePicChange = async (event) => {
    const file = event.target.files[0];
    if (file) {
      if (!csrfToken) {
        toast.error('CSRF token not available. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'settings-toast',
        });
        return;
      }
      const formData = new FormData();
      formData.append('profilePicture', file);

      try {
        const userId = sessionStorage.getItem('userId');
        const response = await fetch(`http://localhost:3000/api/v1/auth/updateCustomer/${userId}`, {
          method: 'PUT',
          body: formData,
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem('token')}`,
            'X-CSRF-Token': csrfToken,
          },
          credentials: 'include',
        });

        if (response.ok) {
          const data = await response.json();
          toast.success('Profile picture updated successfully.', {
            autoClose: 3000,
            hideProgressBar: true,
            theme: 'light',
            containerId: 'settings-toast',
          });
          setProfilePic(data.data.image);
        } else {
          const errorData = await response.json();
          toast.error(errorData.message || 'Failed to upload profile picture.', {
            autoClose: 3000,
            hideProgressBar: true,
            theme: 'light',
            containerId: 'settings-toast',
          });
        }
      } catch (error) {
        console.error('Error uploading profile picture:', error);
        toast.error('Error uploading profile picture.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'settings-toast',
        });
      }
    }
  };

  const validateProfileForm = () => {
    const newErrors = {};
    if (!userData.fullName.trim()) newErrors.fullName = 'Full name is required.';
    if (userData.fullName.split(' ').length < 2) newErrors.fullName = 'Please enter both first and last name.';
    if (!userData.phone.trim()) newErrors.phone = 'Phone number is required.';
    if (!userData.email.trim()) newErrors.email = 'Email address is required.';
    else if (!/\S+@\S+\.\S+/.test(userData.email)) newErrors.email = 'Invalid email address.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleProfileUpdate = async () => {
    if (!validateProfileForm()) return;
    if (!csrfToken) {
      toast.error('CSRF token not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'settings-toast',
      });
      return;
    }
    setIsLoading(true);
    const userId = sessionStorage.getItem('userId');
    const updatedData = {
      fname: userData.fullName.split(' ')[0],
      lname: userData.fullName.split(' ').slice(1).join(' ') || '',
      phone: userData.phone,
      email: userData.email,
    };

    try {
      const response = await fetch(`http://localhost:3000/api/v1/auth/updateCustomer/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        credentials: 'include',
        body: JSON.stringify(updatedData),
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('Profile updated successfully.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'settings-toast',
        });
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update profile.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'settings-toast',
        });
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Error updating profile.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'settings-toast',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const validatePasswordForm = () => {
    const newErrors = {};
    if (!userData.oldPassword.trim()) newErrors.oldPassword = 'Old password is required.';
    if (!userData.newPassword.trim()) newErrors.newPassword = 'New password is required.';
    else if (userData.newPassword.length < 6) newErrors.newPassword = 'New password must be at least 6 characters.';
    if (!userData.confirmPassword.trim()) newErrors.confirmPassword = 'Confirm password is required.';
    else if (userData.newPassword !== userData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePasswordChange = async () => {
    if (!validatePasswordForm()) return;
    if (!csrfToken) {
      toast.error('CSRF token not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'settings-toast',
      });
      return;
    }
    setIsLoading(true);
    const userId = sessionStorage.getItem('userId');
    const passwordData = {
      oldPassword: userData.oldPassword,
      newPassword: userData.newPassword,
    };

    try {
      const response = await fetch(`http://localhost:3000/api/v1/auth/updatePassword/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        credentials: 'include',
        body: JSON.stringify(passwordData),
      });

      if (response.ok) {
        toast.success('Password updated successfully.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'settings-toast',
        });
        setUserData((prev) => ({
          ...prev,
          oldPassword: '',
          newPassword: '',
          confirmPassword: '',
        }));
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update password.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'settings-toast',
        });
      }
    } catch (error) {
      console.error('Error updating password:', error);
      toast.error('Error updating password.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'settings-toast',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading)
    return <div className="p-4 text-gray-700 font-inter">Loading...</div>;

  return (
    <div className="max-w-7xl p-4 bg-gray-100 font-inter min-h-screen">
      <h2 className="text-xl font-semibold text-black mb-8 flex items-center space-x-2">
        <FaCog className="text-[#1C69D3]" />
        <span>Settings</span>
      </h2>

      <div className="bg-white rounded-lg border border-gray-200 shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">Profile Picture</h3>
        <div className="flex justify-center mb-4">
          <div className="relative">
            <div className="w-28 h-28 rounded-full bg-gray-100 overflow-hidden">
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
              className="absolute bottom-0 right-0 p-2 bg-[#1C69D3] text-white rounded-full hover:bg-[#1557B0] transition"
            >
              <FaEdit />
            </button>
          </div>
        </div>
        <input
          type="file"
          accept="image/*"
          onChange={handleProfilePicChange}
          ref={fileInputRef}
          style={{ display: 'none' }}
        />
      </div>

      {/* Profile Update Form */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">Profile Information</h3>
        <form>
          <div className="mb-4">
            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">Full Name</label>
            <input
              type="text"
              id="fullName"
              value={userData.fullName}
              onChange={(e) => {
                setUserData({ ...userData, fullName: e.target.value });
                setErrors({ ...errors, fullName: '' });
              }}
              className="mt-1 p-2 w-full text-black border border-gray-200 rounded-md focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            />
            {errors.fullName && <p className="text-red-600 text-sm mt-1">{errors.fullName}</p>}
          </div>

          <div className="mb-4">
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700">Phone Number</label>
            <input
              type="text"
              id="phone"
              value={userData.phone}
              onChange={(e) => {
                setUserData({ ...userData, phone: e.target.value });
                setErrors({ ...errors, phone: '' });
              }}
              className="mt-1 p-2 w-full text-black border border-gray-200 rounded-md focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            />
            {errors.phone && <p className="text-red-600 text-sm mt-1">{errors.phone}</p>}
          </div>

          <div className="mb-4">
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email Address</label>
            <input
              type="email"
              id="email"
              value={userData.email}
              onChange={(e) => {
                setUserData({ ...userData, email: e.target.value });
                setErrors({ ...errors, email: '' });
              }}
              className="mt-1 p-2 w-full text-black border border-gray-200 rounded-md focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            />
            {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email}</p>}
          </div>

          <button
            type="button"
            onClick={handleProfileUpdate}
            className="py-2 px-4 bg-[#1C69D3] w-[140px] text-white rounded-md hover:bg-[#1557B0] transition disabled:bg-gray-400"
            disabled={isLoading}
          >
            {isLoading ? 'Updating...' : 'Update Profile'}
          </button>
        </form>
      </div>

      {/* Password Change Form */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">Change Password</h3>
        <form>
          <div className="mb-4 relative">
            <label htmlFor="oldPassword" className="block text-sm font-medium text-gray-700">Old Password</label>
            <input
              type={showOldPassword ? 'text' : 'password'}
              id="oldPassword"
              value={userData.oldPassword}
              onChange={(e) => {
                setUserData({ ...userData, oldPassword: e.target.value });
                setErrors({ ...errors, oldPassword: '' });
              }}
              className="mt-1 p-2 w-full border border-gray-200 rounded-md text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent pr-10"
            />
            <div
              className="absolute right-3 top-[38px] cursor-pointer text-gray-600"
              onClick={() => setShowOldPassword(!showOldPassword)}
            >
              {showOldPassword ? <FaEyeSlash /> : <FaEye />}
            </div>
            {errors.oldPassword && <p className="text-red-600 text-sm mt-1">{errors.oldPassword}</p>}
          </div>

          <div className="mb-4 relative">
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">New Password</label>
            <input
              type={showNewPassword ? 'text' : 'password'}
              id="newPassword"
              value={userData.newPassword}
              onChange={(e) => {
                setUserData({ ...userData, newPassword: e.target.value });
                setErrors({ ...errors, newPassword: '' });
              }}
              className="mt-1 p-2 w-full border border-gray-200 rounded-md text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent pr-10"
            />
            <div
              className="absolute right-3 top-[38px] cursor-pointer text-gray-600"
              onClick={() => setShowNewPassword(!showNewPassword)}
            >
              {showNewPassword ? <FaEyeSlash /> : <FaEye />}
            </div>
            {errors.newPassword && <p className="text-red-600 text-sm mt-1">{errors.newPassword}</p>}
          </div>

          <div className="mb-4 relative">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">Confirm Password</label>
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              id="confirmPassword"
              value={userData.confirmPassword}
              onChange={(e) => {
                setUserData({ ...userData, confirmPassword: e.target.value });
                setErrors({ ...errors, confirmPassword: '' });
              }}
              className="mt-1 p-2 w-full border border-gray-200 rounded-md text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent pr-10"
            />
            <div
              className="absolute right-3 top-[38px] cursor-pointer text-gray-600"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
            </div>
            {errors.confirmPassword && <p className="text-red-600 text-sm mt-1">{errors.confirmPassword}</p>}
          </div>

          <button
            type="button"
            onClick={handlePasswordChange}
            className="py-2 px-4 bg-[#1C69D3] text-white rounded-md hover:bg-[#1557B0] transition disabled:bg-gray-400"
            disabled={isLoading}
          >
            {isLoading ? 'Updating...' : 'Change Password'}
          </button>
        </form>
      </div>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
        containerId="settings-toast"
        toastClassName="z-[9999]"
      />
    </div>
  );
};

export default Settings;
