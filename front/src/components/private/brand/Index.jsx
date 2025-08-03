import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useState, useEffect } from 'react';
import { confirmAlert } from 'react-confirm-alert';
import 'react-confirm-alert/src/react-confirm-alert.css';
import { FaEdit, FaSearch, FaTags, FaTrash } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const AllBrand = () => {
  const [search, setSearch] = useState('');
  const [csrfToken, setCsrfToken] = useState('');
  const queryClient = useQueryClient();
  const navigate = useNavigate();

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
        toast.error('Failed to initialize brands. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'all-brand-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch brands
  const { data, isLoading, error } = useQuery({
    queryKey: ['brands'],
    queryFn: async () => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      const res = await axios.get('http://localhost:3000/api/v1/brand/getBrands', {
        headers: {
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data;
    },
    enabled: !!csrfToken, // Only run query when csrfToken is available
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (brandId) => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      await axios.delete(`http://localhost:3000/api/v1/brand/deleteBrand/${brandId}`, {
        headers: {
          Authorization: 'Bearer ' + sessionStorage.getItem('token'),
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      toast.success('Brand deleted successfully.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'all-brand-toast',
      });
      queryClient.invalidateQueries(['brands']);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to delete brand.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'all-brand-toast',
      });
    },
  });

  // Confirm delete
  const handleDelete = (id) => {
    confirmAlert({
      title: 'Confirm Delete',
      message: 'Are you sure you want to delete this brand?',
      buttons: [
        { label: 'Yes', onClick: () => deleteMutation.mutate(id) },
        { label: 'No' },
      ],
    });
  };

  // Filter by name
  const filteredBrands = data?.data?.filter((brand) =>
    brand.name.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading)
    return <div className="p-4 text-gray-700 font-inter">Loading...</div>;
  if (error)
    return (
      <div className="p-4 text-red-600 font-inter">
        {error.message === 'CSRF token not available'
          ? 'Initializing brands... Please wait.'
          : error.response?.data?.message || 'Error loading brands.'}
      </div>
    );

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-6">
        <ToastContainer
          theme="light"
          hideProgressBar
          position="top-right"
          autoClose={3000}
          closeOnClick
          pauseOnHover
          draggable
          containerId="all-brand-toast"
        />
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-black flex items-center">
            <FaTags className="mr-2 text-[#1C69D3]" /> Brands ({filteredBrands?.length || 0})
          </h2>
          <div className="relative w-96">
            <input
              type="text"
              placeholder="Search Brand..."
              className="border border-gray-200 rounded-lg pl-10 pr-4 py-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <FaSearch className="absolute left-3 top-3 text-gray-600" />
          </div>
        </div>
        <table className="min-w-full rounded-lg overflow-hidden shadow-md">
          <thead className="bg-gray-100 text-center text-black">
            <tr>
              <th className="py-3 px-4">SN</th>
              <th className="py-3 px-4">Brand Name</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredBrands?.map((brand, index) => (
              <tr key={brand._id} className="text-[15px] text-black text-center hover:bg-gray-50">
                <td className="py-3 px-4">{index + 1}</td>
                <td className="py-3 px-4">{brand.name}</td>
                <td className="py-3 px-4">{brand.description}</td>
                <td className="py-3 px-4">
                  <div className="flex justify-center gap-4">
                    <button
                      className="text-[#1C69D3] hover:text-[#1557B0]"
                      onClick={() => navigate(`/admin/brand/edit-brand/${brand._id}`)}
                    >
                      <FaEdit />
                    </button>
                    <button
                      className="text-[#E53E3E] hover:text-[#C53030]"
                      onClick={() => handleDelete(brand._id)}
                    >
                      <FaTrash />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredBrands?.length === 0 && (
              <tr>
                <td colSpan={4} className="py-4 text-center text-gray-600">
                  No brands found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AllBrand;
