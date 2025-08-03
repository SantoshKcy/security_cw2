import { useMutation, useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useState, useEffect } from 'react';
import { FaPlus } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const AddSubcategory = () => {
  const [subcategory, setSubcategory] = useState({
    name: '',
    description: '',
    category: '',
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
          containerId: 'add-subcategory-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch categories for dropdown
  const { data: categoriesData } = useQuery({
    queryKey: ['all-categories'],
    queryFn: async () => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      const res = await axios.get('http://localhost:3000/api/v1/category/getCategories', {
        headers: {
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data?.data || [];
    },
    enabled: !!csrfToken, // Only run query when csrfToken is available
  });

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setSubcategory({ ...subcategory, [name]: value });
    setErrors({ ...errors, [name]: '' }); // Clear error
  };

  // Validation
  const validateForm = () => {
    const newErrors = {};
    if (!subcategory.name.trim()) newErrors.name = 'Please enter subcategory name.';
    if (!subcategory.description.trim()) newErrors.description = 'Please enter description.';
    if (!subcategory.category.trim()) newErrors.category = 'Please select a category.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Mutation to create subcategory
  const createSubcategoryMutation = useMutation({
    mutationKey: ['CREATE_SUBCATEGORY'],
    mutationFn: async () => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      return axios.post('http://localhost:3000/api/v1/subcategory/createSubcategory', subcategory, {
        headers: {
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      toast.success('Subcategory added successfully.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-subcategory-toast',
      });
      setSubcategory({ name: '', description: '', category: '' });
    },
    onError: (err) => {
      const message = err.response?.data?.message || 'Failed to create subcategory.';
      toast.error(message, {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-subcategory-toast',
      });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!csrfToken) {
      toast.error('CSRF token not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-subcategory-toast',
      });
      return;
    }
    createSubcategoryMutation.mutate();
  };

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl text-black font-semibold flex items-center mb-6">
          <FaPlus className="mr-2 text-[#1C69D3]" /> Add New Subcategory
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-gray-700 mb-2">Subcategory Name</label>
            <input
              type="text"
              name="name"
              value={subcategory.name}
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
              value={subcategory.description}
              onChange={handleChange}
              className="border border-gray-200 rounded-lg p-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            />
            {errors.description && <p className="text-red-600 text-sm mt-1">{errors.description}</p>}
          </div>

          {/* Category Dropdown */}
          <div>
            <label className="block text-gray-700 mb-2">Category</label>
            <select
              name="category"
              value={subcategory.category}
              onChange={handleChange}
              className="border border-gray-200 rounded-lg p-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            >
              <option value="">-- Select Category --</option>
              {categoriesData?.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.category && <p className="text-red-600 text-sm mt-1">{errors.category}</p>}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="bg-[#1C69D3] text-white px-4 py-2 rounded-lg hover:bg-[#1557B0] transition disabled:bg-gray-400"
            disabled={createSubcategoryMutation.isLoading}
          >
            {createSubcategoryMutation.isLoading ? "Adding..." : "Add Subcategory"}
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
          containerId="add-subcategory-toast"
        />
      </div>
    </div>
  );
};

export default AddSubcategory;
