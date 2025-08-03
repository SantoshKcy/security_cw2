import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useEffect, useState } from "react";
import { FaEdit } from "react-icons/fa";
import { useNavigate, useParams } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const EditSubcategory = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [subcategory, setSubcategory] = useState({
    name: "",
    description: "",
    category: "",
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
          containerId: 'edit-subcategory-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch all categories for dropdown
  const { data: categoryData } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      const res = await axios.get("http://localhost:3000/api/v1/category/getCategories", {
        headers: {
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data;
    },
    enabled: !!csrfToken,
  });

  // Fetch subcategory details
  const { data, isLoading, error } = useQuery({
    queryKey: ["SUBCATEGORY_DETAILS", id],
    enabled: !!id && !!csrfToken,
    queryFn: async () => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      const res = await axios.get(`http://localhost:3000/api/v1/subcategory/getSubcategory/${id}`, {
        headers: {
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data;
    },
    onError: (err) => {
      console.error("Error fetching subcategory:", err);
      toast.error(err.response?.data?.message || 'Failed to load subcategory details.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-subcategory-toast',
      });
    },
  });

  useEffect(() => {
    if (data?.data) {
      setSubcategory({
        name: data.data.name || "",
        description: data.data.description || "",
        category: data.data.category?._id || data.data.category || "",
      });
    }
  }, [data]);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setSubcategory({ ...subcategory, [name]: value });
    setErrors({ ...errors, [name]: "" });
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    if (!subcategory.name.trim()) newErrors.name = "Subcategory name is required.";
    if (!subcategory.description.trim()) newErrors.description = "Description is required.";
    if (!subcategory.category) newErrors.category = "Please select a category.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Update subcategory mutation
  const updateSubcategoryMutation = useMutation({
    mutationFn: async (payload) => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      return axios.put(
        `http://localhost:3000/api/v1/subcategory/updateSubcategory/${id}`,
        payload,
        {
          headers: {
            Authorization: 'Bearer ' + sessionStorage.getItem('token'),
            'X-CSRF-Token': csrfToken,
          },
          withCredentials: true,
        }
      );
    },
    onSuccess: () => {
      toast.success("Subcategory updated successfully.", {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-subcategory-toast',
      });
      setTimeout(() => navigate("/admin/subcategory/all-subcategories"), 2000);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update subcategory.", {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-subcategory-toast',
      });
    },
  });

  // Submit handler
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!csrfToken) {
      toast.error('CSRF token not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-subcategory-toast',
      });
      return;
    }
    updateSubcategoryMutation.mutate(subcategory);
  };

  if (isLoading)
    return <p className="p-4 text-gray-700 font-inter">Loading...</p>;
  if (error)
    return (
      <p className="p-4 text-red-600 font-inter">
        {error.message === 'CSRF token not available'
          ? 'Initializing form... Please wait.'
          : error.response?.data?.message || 'Error loading subcategory.'}
      </p>
    );

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl text-black font-semibold flex items-center mb-6">
          <FaEdit className="mr-2 text-[#1C69D3]" /> Edit Subcategory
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
            ></textarea>
            {errors.description && <p className="text-red-600 text-sm mt-1">{errors.description}</p>}
          </div>

          {/* Category Select */}
          <div>
            <label className="block text-gray-700 mb-2">Category</label>
            <select
              name="category"
              value={subcategory.category}
              onChange={handleChange}
              className="border border-gray-200 rounded-lg p-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            >
              <option value="">-- Select Category --</option>
              {categoryData?.data?.map((cat) => (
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
            disabled={updateSubcategoryMutation.isLoading}
          >
            {updateSubcategoryMutation.isLoading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5 text-gray-200" viewBox="0 0 24 24">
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
                Updating...
              </span>
            ) : (
              "Update Subcategory"
            )}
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
          containerId="edit-subcategory-toast"
        />
      </div>
    </div>
  );
};

export default EditSubcategory;
