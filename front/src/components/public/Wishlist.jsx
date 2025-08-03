import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { FaTrash } from 'react-icons/fa';
import { NavLink } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Footer from '../common/customer/Footer';
import Navbar from '../common/customer/Navbar';
import { useEffect, useState } from 'react';

const customerId = localStorage.getItem('userId');

export default function Wishlist() {
  const queryClient = useQueryClient();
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
        toast.error('Failed to initialize wishlist. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'wishlist-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch wishlist
  const { data: wishlistData = [], isLoading, error } = useQuery({
    queryKey: ['wishlist', customerId],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      const res = await axios.get(`http://localhost:3000/api/v1/wishlist/customer/${customerId}`, {
        headers: {
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data?.wishlist || [];
    },
    enabled: !!customerId && !!csrfToken,
    onError: (err) => {
      console.error('Failed to fetch wishlist:', err);
    },
  });

  // Remove from wishlist mutation
  const removeFromWishlist = useMutation({
    mutationFn: async (productId) => {
      if (!csrfToken) throw new Error('CSRF token not available');
      await axios.delete(
        `http://localhost:3000/api/v1/wishlist/remove/${productId}?customerId=${customerId}`,
        {
          headers: {
            'X-CSRF-Token': csrfToken,
          },
          withCredentials: true,
        }
      );
    },
    onSuccess: () => {
      toast.success('Product removed from wishlist!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'wishlist-toast',
      });
      queryClient.invalidateQueries(['wishlist', customerId]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to remove from wishlist', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'wishlist-toast',
      });
    },
  });

  // Clear wishlist mutation
  const clearWishlist = useMutation({
    mutationFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      await axios.delete(`http://localhost:3000/api/v1/wishlist/${customerId}`, {
        headers: {
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      toast.success('Wishlist cleared!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'wishlist-toast',
      });
      queryClient.invalidateQueries(['wishlist', customerId]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to clear wishlist', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'wishlist-toast',
      });
    },
  });

  if (isLoading) {
    return (
      <div className="text-gray-700 font-inter py-16 px-8 text-center">
        Loading wishlist...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-600 font-inter py-16 px-8 text-center">
        {error.message === 'CSRF token not available'
          ? 'Initializing wishlist... Please wait.'
          : error.response?.data?.message || 'Failed to load wishlist.'}
      </div>
    );
  }

  if (!Array.isArray(wishlistData)) {
    return (
      <div className="text-red-600 font-inter py-16 px-8 text-center">
        Invalid wishlist data received. Please try again later.
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <section className="min-h-screen bg-gray-100 text-black py-16 px-8 font-inter">
        <div className="max-w-screen-xl mx-auto">
          {/* Breadcrumb + Heading */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-1 text-black">Your Wishlist</h1>
            <nav className="text-sm text-gray-700 mb-4">
              <NavLink
                to="/"
                className="hover:text-[#1C69D3] transition-colors duration-200"
              >
                Home
              </NavLink>
              <span className="mx-2">/</span>
              <span className="text-black">Wishlist</span>
            </nav>
          </div>

          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-black">Saved Products</h2>
            {wishlistData.length > 0 && (
              <button
                onClick={() => clearWishlist.mutate()}
                className="bg-[#1C69D3] hover:bg-[#1557B0] text-white py-2 px-4 rounded transition-colors duration-200"
              >
                Clear Wishlist
              </button>
            )}
          </div>

          {wishlistData.length === 0 ? (
            <p className="text-gray-600 font-inter">Your wishlist is empty.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6">
              {wishlistData.map((item) => (
                <div
                  key={item.productId._id}
                  className="bg-white p-4 rounded-md relative hover:shadow-xl hover:scale-105 transform transition-transform duration-300 ease-in-out border border-gray-200"
                >
                  <NavLink to={`/product/${item.productId._id}`} className="block">
                    <img
                      src={`http://localhost:3000/uploads/${
                        item.productId.image?.[0] || 'default.jpg'
                      }`}
                      alt={item.productId.name}
                      className="w-full h-32 object-cover rounded-md mb-3"
                    />
                    <h3 className="text-[16px] font-medium text-black mb-1">
                      {item.productId.name}
                    </h3>
                    <p className="text-black text-[16px] mb-2">
                      Rs. {item.productId.price}
                    </p>
                    <p className="text-gray-700 text-[16px] line-clamp-2">
                      {item.productId.description}
                    </p>
                  </NavLink>
                  <button
                    onClick={() => removeFromWishlist.mutate(item.productId._id)}
                    className="absolute top-2 right-2 p-2 bg-gray-100 border border-gray-200 hover:bg-[#1557B0] rounded-full transition-colors duration-200"
                  >
                    <FaTrash className="text-gray-700 hover:text-white text-sm" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <ToastContainer
          hideProgressBar
          theme="light"
          position="top-right"
          autoClose={3000}
          closeOnClick
          pauseOnHover
          draggable
          containerId="wishlist-toast"
        />
      </section>
      <Footer />
    </>
  );
}
