import { useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { useState, useEffect } from 'react';
import { FaPlus } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const AddCategory = () => {
  const [category, setCategory] = useState({
    name: '',
    description: '',
    image: null,
  });
  const [imagePreview, setImagePreview] = useState(null);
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
          containerId: 'add-category-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Handle text input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setCategory({ ...category, [name]: value });
    setErrors({ ...errors, [name]: '' }); // Clear error on change
  };

  // Handle image selection and preview
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCategory({ ...category, image: file });
      setImagePreview(URL.createObjectURL(file));
      setErrors({ ...errors, image: '' }); // Clear error
    }
  };

  // Validation
  const validateForm = () => {
    const newErrors = {};
    if (!category.name.trim()) newErrors.name = 'Please enter category name.';
    if (!category.description.trim()) newErrors.description = 'Please enter description.';
    if (!category.image) newErrors.image = 'Please upload an image.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // React Query mutation for adding category
  const addCategoryMutation = useMutation({
    mutationKey: ['ADD_CATEGORY'],
    mutationFn: async (formData) => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      return axios.post('http://localhost:3000/api/v1/category/createCategory', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      toast.success('Category added successfully.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-category-toast',
      });
      setCategory({ name: '', description: '', image: null });
      setImagePreview(null);
      document.getElementById('imageInput').value = '';
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to add category. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-category-toast',
      });
    },
  });

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }
    if (!csrfToken) {
      toast.error('CSRF token not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-category-toast',
      });
      return;
    }

    const formData = new FormData();
    formData.append('name', category.name);
    formData.append('description', category.description);
    formData.append('categoryImage', category.image);

    addCategoryMutation.mutate(formData);
  };

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl text-black font-semibold flex items-center mb-6">
          <FaPlus className="mr-2 text-[#1C69D3]" /> Add New Category
        </h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Category Name */}
          <div>
            <label className="block text-gray-700 mb-2">Category Name</label>
            <input
              type="text"
              name="name"
              value={category.name}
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
              value={category.description}
              onChange={handleChange}
              className="border border-gray-200 rounded-lg p-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            ></textarea>
            {errors.description && <p className="text-red-600 text-sm mt-1">{errors.description}</p>}
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-gray-700 mb-2">Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="border border-gray-200 rounded-lg p-2 w-full text-gray-700 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              id="imageInput"
            />
            {errors.image && <p className="text-red-600 text-sm mt-1">{errors.image}</p>}
            {imagePreview && (
              <div className="mt-4">
                <p className="text-gray-600">Image Preview:</p>
                <img
                  src={imagePreview}
                  alt="Selected"
                  className="mt-2 w-40 h-40 object-cover rounded-lg border border-gray-200"
                />
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="bg-[#1C69D3] text-white px-4 py-2 rounded-lg hover:bg-[#1557B0] transition disabled:bg-gray-400"
            disabled={addCategoryMutation.isLoading}
          >
            {addCategoryMutation.isLoading ? 'Adding...' : 'Add Category'}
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
          containerId="add-category-toast"
        />
      </div>
    </div>
  );
};

export default AddCategory;
