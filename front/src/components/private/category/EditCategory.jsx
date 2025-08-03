import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useEffect, useState } from "react";
import { FaEdit } from "react-icons/fa";
import { useNavigate, useParams } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const EditCategory = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [category, setCategory] = useState({
    name: "",
    description: "",
    image: "",
  });
  const [imagePreview, setImagePreview] = useState(null);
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
          containerId: 'edit-category-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch category details
  const { data, isLoading, error } = useQuery({
    queryKey: ["CATEGORY_DETAILS", id],
    enabled: !!id && !!csrfToken, // Only fetch if id and csrfToken exist
    queryFn: async () => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      const res = await axios.get(`http://localhost:3000/api/v1/category/getCategory/${id}`, {
        headers: {
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data;
    },
    onError: (err) => {
      console.error("Error fetching category:", err);
      toast.error(err.response?.data?.message || 'Failed to load category details.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-category-toast',
      });
    },
  });

  // Populate form with fetched data
  useEffect(() => {
    if (data && data.data) {
      setCategory({
        name: data.data.name || "",
        description: data.data.description || "",
        image: data.data.image || "",
      });
      setImagePreview(data.data.image ? `http://localhost:3000/uploads/${data.data.image}` : null);
    }
  }, [data]);

  // Handle image selection and preview
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCategory({ ...category, image: file });
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // Mutation for updating category
  const updateCategoryMutation = useMutation({
    mutationKey: ["UPDATE_CATEGORY", id],
    mutationFn: async (formData) => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      return axios.put(`http://localhost:3000/api/v1/category/updateCategory/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      console.log("Category updated successfully.");
      toast.success("Category updated successfully.", {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-category-toast',
      });
      setTimeout(() => navigate("/admin/category/all-categories"), 3000);
    },
    onError: (error) => {
      console.error(error);
      toast.error(error.response?.data?.message || "Failed to update category. Please try again.", {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-category-toast',
      });
    },
  });

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!csrfToken) {
      toast.error('CSRF token not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-category-toast',
      });
      return;
    }
    const formData = new FormData();
    formData.append("name", category.name);
    formData.append("description", category.description);
    if (typeof category.image !== 'string' && category.image) {
      formData.append("categoryImage", category.image);
    }
    updateCategoryMutation.mutate(formData);
  };

  if (isLoading)
    return <p className="p-4 text-gray-700 font-inter">Loading...</p>;
  if (error)
    return (
      <p className="p-4 text-red-600 font-inter">
        {error.message === 'CSRF token not available'
          ? 'Initializing form... Please wait.'
          : error.response?.data?.message || 'Error loading category.'}
      </p>
    );

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl text-black font-semibold flex items-center mb-6">
          <FaEdit className="mr-2 text-[#1C69D3]" /> Edit Category
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category Name */}
          <div>
            <label className="block text-gray-700 mb-2">Category Name</label>
            <input
              type="text"
              name="name"
              value={category.name}
              onChange={(e) => setCategory({ ...category, name: e.target.value })}
              required
              className="border border-gray-200 rounded-lg p-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-gray-700 mb-2">Description</label>
            <textarea
              name="description"
              value={category.description}
              onChange={(e) => setCategory({ ...category, description: e.target.value })}
              required
              className="border border-gray-200 rounded-lg p-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            ></textarea>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-gray-700 mb-2">Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="border border-gray-200 rounded-lg p-2 w-full text-gray-700 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            />
            {imagePreview && (
              <div className="mt-4">
                <p className="text-gray-600">Current Image:</p>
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
            disabled={updateCategoryMutation.isLoading}
          >
            {updateCategoryMutation.isLoading ? "Updating..." : "Update Category"}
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
          containerId="edit-category-toast"
        />
      </div>
    </div>
  );
};

export default EditCategory;
