import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { confirmAlert } from 'react-confirm-alert';
import 'react-confirm-alert/src/react-confirm-alert.css';
import { FaEdit, FaSearch, FaTrash } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const AllProducts = () => {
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
        toast.error('Failed to initialize products. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'all-products-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch all products
  const { data, isLoading, error } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      const res = await axios.get('http://localhost:3000/api/v1/product', {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data;
    },
    enabled: !!csrfToken,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (productId) => {
      if (!csrfToken) throw new Error('CSRF token not available');
      await axios.delete(`http://localhost:3000/api/v1/product/${productId}`, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      toast.success('Product deleted successfully.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'all-products-toast',
      });
      queryClient.invalidateQueries(['products']);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to delete product.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'all-products-toast',
      });
    },
  });

  // Confirm delete
  const handleDelete = (id) => {
    confirmAlert({
      title: 'Confirm Delete',
      message: 'Are you sure you want to delete this product?',
      buttons: [
        { label: 'Yes', onClick: () => deleteMutation.mutate(id) },
        { label: 'No' },
      ],
    });
  };

  const filteredProducts = data?.data?.filter((prod) =>
    prod.name.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading)
    return <div className="p-4 text-gray-700 font-inter text-center">Loading...</div>;
  if (error)
    return (
      <div className="p-4 text-red-600 font-inter text-center">
        {error.message === 'CSRF token not available'
          ? 'Initializing products... Please wait.'
          : error.response?.data?.message || 'Error loading products.'}
      </div>
    );

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen">
      <div className="max-w-7xl mx-auto bg-white rounded-lg shadow-md p-6">
        <ToastContainer
          theme="light"
          hideProgressBar
          position="top-right"
          autoClose={3000}
          closeOnClick
          pauseOnHover
          draggable
          containerId="all-products-toast"
        />
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-black">
            Products ({filteredProducts?.length || 0})
          </h2>
          <div className="relative w-96">
            <input
              type="text"
              placeholder="Search Product..."
              className="border border-gray-200 rounded-lg pl-10 pr-4 py-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <FaSearch className="absolute left-3 top-3 text-gray-600" />
          </div>
        </div>
        <table className="min-w-full bg-white rounded-lg overflow-hidden">
          <thead className="bg-gray-100 text-center text-black">
            <tr>
              <th className="py-3 px-4">SN</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Images</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Subcategory</th>
              <th className="py-3 px-4">Price</th>
              <th className="py-3 px-4">Quantity</th>
              <th className="py-3 px-4">Brand</th>
              <th className="py-3 px-4">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts?.length > 0 ? (
              filteredProducts.map((prod, index) => (
                <tr
                  key={prod._id}
                  className="text-center text-[15px] hover:bg-gray-50 text-black"
                >
                  <td className="py-3 px-4">{index + 1}</td>
                  <td className="py-3 px-4">{prod.name}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2 justify-center">
                      {prod.image?.slice(0, 2).map((img, idx) => (
                        <img
                          key={idx}
                          src={`http://localhost:3000/uploads/${img}`}
                          alt={`Product ${idx}`}
                          className="w-12 h-12 object-cover rounded border border-gray-200"
                        />
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4">{prod.category?.name || 'N/A'}</td>
                  <td className="py-3 px-4">{prod.subcategory?.name || 'N/A'}</td>
                  <td className="py-3 px-4">Rs. {prod.price}</td>
                  <td className="py-3 px-4">{prod.quantity}</td>
                  <td className="py-3 px-4">{prod.brand?.name || 'N/A'}</td>
                  <td className="py-3 px-4">
                    <div className="flex justify-center gap-4">
                      <button
                        className="text-[#1C69D3] hover:text-[#1557B0]"
                        onClick={() => navigate(`/admin/edit-product/${prod._id}`)}
                      >
                        <FaEdit />
                      </button>
                      <button
                        className="text-[#E53E3E] hover:text-[#C53030]"
                        onClick={() => handleDelete(prod._id)}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="9" className="py-4 text-center text-gray-600">
                  No products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AllProducts;
