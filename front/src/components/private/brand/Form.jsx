import { useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { useState, useEffect } from 'react';
import { FaPlus } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const AddBrand = () => {
  const [brand, setBrand] = useState({
    name: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [csrfToken, setCsrfToken] = useState('');

  // Fetch CSRF token on mount
  useEffect(() => {
    const fetchCsrfToken = async () => {
      try {
        const res = await axios.get('http://localhost:3000/api/v1/auth/csrf-token', {
          withCredentials: true,
        });
        setCsrfToken(res.data.csrfToken);
      } catch (err) {
        console.error('Failed to fetch CSRF token:', err);
        toast.error('Failed to initialize form. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'add-brand-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setBrand({ ...brand, [name]: value });
    setErrors({ ...errors, [name]: '' }); // Clear error on change
  };

  // Validation
  const validateForm = () => {
    const newErrors = {};
    if (!brand.name.trim()) newErrors.name = 'Please enter brand name.';
    if (!brand.description.trim()) newErrors.description = 'Please enter description.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Mutation to create brand
  const addBrandMutation = useMutation({
    mutationKey: ['ADD_BRAND'],
    mutationFn: async () => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      return axios.post('http://localhost:3000/api/v1/brand/createBrand', brand, {
        headers: {
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      toast.success('Brand added successfully.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-brand-toast',
      });
      setBrand({ name: '', description: '' });
    },
    onError: (error) => {
      const msg = error?.response?.data?.message || 'Failed to add brand. Please try again.';
      toast.error(msg, {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-brand-toast',
      });
    },
  });

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!csrfToken) {
      toast.error('CSRF token not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-brand-toast',
      });
      return;
    }
    addBrandMutation.mutate();
  };

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl text-black font-semibold flex items-center mb-6">
          <FaPlus className="mr-2 text-[#1C69D3]" /> Add New Brand
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Brand Name */}
          <div>
            <label className="block text-gray-700 mb-2">Brand Name</label>
            <input
              type="text"
              name="name"
              value={brand.name}
              onChange={handleChange}
              className="border border-gray-200 rounded-lg p-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            />
            {errors.name && <p className="text-red-600 text-sm mt-1">{errors.name}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-gray-700 mb-2">Description</label>
            <textarea
              name="description"
              value={brand.description}
              onChange={handleChange}
              className="border border-gray-200 rounded-lg p-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            ></textarea>
            {errors.description && <p className="text-red-600 text-sm mt-1">{errors.description}</p>}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="bg-[#1C69D3] text-white px-4 py-2 rounded-lg hover:bg-[#1557B0] transition disabled:bg-gray-400"
            disabled={addBrandMutation.isLoading}
          >
            {addBrandMutation.isLoading ? 'Adding...' : 'Add Brand'}
          </button>
        </form>
        <ToastContainer
          theme="light"
          hideProgressBar
          position="top-right"
          autoClose={3000}
          closeOnClick
          pauseOnHover
          draggable
          containerId="add-brand-toast"
        />
      </div>
    </div>
  );
};

export default AddBrand;
