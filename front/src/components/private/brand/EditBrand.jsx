import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useEffect, useState } from "react";
import { FaEdit } from "react-icons/fa";
import { useNavigate, useParams } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const EditBrand = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [brand, setBrand] = useState({
    name: "",
    description: "",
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
          containerId: 'edit-brand-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch brand details
  const { data, isLoading, error } = useQuery({
    queryKey: ["BRAND_DETAILS", id],
    enabled: !!id && !!csrfToken,
    queryFn: async () => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      const res = await axios.get(`http://localhost:3000/api/v1/brand/getBrand/${id}`, {
        headers: {
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data;
    },
    onError: (err) => {
      console.error("Error fetching brand:", err);
      toast.error(err.response?.data?.message || 'Failed to load brand details.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-brand-toast',
      });
    },
  });

  useEffect(() => {
    if (data && data.data) {
      setBrand({
        name: data.data.name || "",
        description: data.data.description || "",
      });
    }
  }, [data]);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setBrand({ ...brand, [name]: value });
    setErrors({ ...errors, [name]: "" });
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    if (!brand.name.trim()) newErrors.name = "Brand name is required.";
    if (!brand.description.trim()) newErrors.description = "Description is required.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Update brand mutation
  const updateBrandMutation = useMutation({
    mutationKey: ["UPDATE_BRAND", id],
    mutationFn: async (updatedData) => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      return axios.put(`http://localhost:3000/api/v1/brand/updateBrand/${id}`, updatedData, {
        headers: {
          "Content-Type": "application/json",
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      toast.success("Brand updated successfully.", {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-brand-toast',
      });
      setTimeout(() => navigate("/admin/brand/all-brands"), 3000);
    },
    onError: (error) => {
      console.error(error);
      toast.error(error.response?.data?.message || "Failed to update brand.", {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-brand-toast',
      });
    },
  });

  // Handle form submit
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!csrfToken) {
      toast.error('CSRF token not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'edit-brand-toast',
      });
      return;
    }
    updateBrandMutation.mutate(brand);
  };

  if (isLoading)
    return <p className="p-4 text-gray-700 font-inter">Loading...</p>;
  if (error)
    return (
      <p className="p-4 text-red-600 font-inter">
        {error.message === 'CSRF token not available'
          ? 'Initializing form... Please wait.'
          : error.response?.data?.message || 'Error loading brand.'}
      </p>
    );

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl text-black font-semibold flex items-center mb-6">
          <FaEdit className="mr-2 text-[#1C69D3]" /> Edit Brand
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
              required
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
              required
              className="border border-gray-200 rounded-lg p-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            ></textarea>
            {errors.description && <p className="text-red-600 text-sm mt-1">{errors.description}</p>}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="bg-[#1C69D3] text-white px-4 py-2 rounded-lg hover:bg-[#1557B0] transition disabled:bg-gray-400"
            disabled={updateBrandMutation.isLoading}
          >
            {updateBrandMutation.isLoading ? "Updating..." : "Update Brand"}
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
          containerId="edit-brand-toast"
        />
      </div>
    </div>
  );
};

export default EditBrand;
