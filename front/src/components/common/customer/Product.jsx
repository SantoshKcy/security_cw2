import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { FaHeart } from 'react-icons/fa';
import { NavLink, useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const customerId = sessionStorage.getItem('userId');

const Product = ({ tag }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [wishlistMap, setWishlistMap] = useState({});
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
        toast.error('Failed to initialize products. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'product-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch products by tag
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['products', tag],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      const res = await axios.get(`http://localhost:3000/api/v1/product?tag=${tag}`, {
        headers: {
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data?.data || [];
    },
    enabled: !!csrfToken,
    onError: (err) => {
      console.error('Failed to fetch products:', err);
    },
  });

  // Fetch user's wishlist
  const { data: wishlistData = [] } = useQuery({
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

  // Convert wishlist array to map for fast lookup
  useEffect(() => {
    if (wishlistData && Array.isArray(wishlistData)) {
      const newMap = {};
      wishlistData.forEach((item) => {
        if (item.productId?._id) {
          newMap[item.productId._id] = true;
        }
      });
      
      // Only update if the map has actually changed
      const currentMapString = JSON.stringify(wishlistMap);
      const newMapString = JSON.stringify(newMap);
      
      if (currentMapString !== newMapString) {
        setWishlistMap(newMap);
      }
    }
  }, [wishlistData]);

  // Add to wishlist mutation
  const addToWishlist = useMutation({
    mutationFn: async (productId) => {
      if (!csrfToken) throw new Error('CSRF token not available');
      await axios.post(
        'http://localhost:3000/api/v1/wishlist/add',
        {
          customerId,
          productId,
        },
        {
          headers: {
            'X-CSRF-Token': csrfToken,
          },
          withCredentials: true,
        }
      );
    },
    onSuccess: () => {
      toast.success('Product added to wishlist!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-toast',
      });
      queryClient.invalidateQueries(['wishlist', customerId]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to add to wishlist', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-toast',
      });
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
        containerId: 'product-toast',
      });
      queryClient.invalidateQueries(['wishlist', customerId]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to remove from wishlist', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-toast',
      });
    },
  });

  // Toggle wishlist
  const handleWishlistToggle = (e, productId) => {
    e.preventDefault(); // Prevent <NavLink> navigation
    if (!customerId) {
      toast.error('Please log in first!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-toast',
      });
      setTimeout(() => navigate('/login'), 2000); // redirect to login after 2 seconds
      return;
    }
    const isWishlisted = wishlistMap[productId];
    isWishlisted ? removeFromWishlist.mutate(productId) : addToWishlist.mutate(productId);
  };

  // Determine stock status and styling
  const getStockStatus = (quantity) => {
    if (quantity === 0) {
      return { text: 'Out of Stock', textColor: 'text-[#E53E3E]' };
    } else if (quantity <= 10 && quantity > 0) {
      return { text: 'Low on Stock', textColor: 'text-yellow-600' };
    } else {
      return { text: 'In Stock', textColor: 'text-green-600' };
    }
  };

  if (isLoading)
    return (
      <div className="text-gray-700 font-inter px-8 py-16 text-center">
        Loading {tag} products...
      </div>
    );
  if (error)
    return (
      <div className="text-red-600 font-inter px-8 py-16 text-center">
        {error.message === 'CSRF token not available'
          ? 'Initializing products... Please wait.'
          : error.response?.data?.message || `Failed to load ${tag} products.`}
      </div>
    );

  if (!Array.isArray(data)) {
    return (
      <div className="text-red-600 font-inter px-8 py-16 text-center">
        Invalid product data received. Please try again later.
      </div>
    );
  }

  return (
    <>
      <section className="bg-gray-100 text-black py-16 px-8 font-inter">
        <div className="max-w-screen-xl mx-auto">
          <h2 className="text-2xl font-semibold mb-8 text-black text-center">{tag} Products</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-8 gap-y-10">
            {data.map((product) => {
              const isWishlisted = wishlistMap[product._id];
              const { text, textColor } = getStockStatus(product.quantity);
              return (
                <NavLink
                  to={`/product/${product._id}`}
                  key={product._id}
                  className="bg-white w-[280px] p-4 rounded-md relative hover:shadow-xl hover:scale-105 transform cursor-pointer transition-transform duration-300 ease-in-out block border border-gray-200"
                >
                  {/* Image + Wishlist Icon */}
                  <div className="relative group">
                    <img
                      src={`http://localhost:3000/uploads/${product.image?.[0] || 'default.jpg'}`}
                      alt={product.name}
                      className="w-full h-[200px] object-cover rounded-md mb-3"
                    />
                    <div
                      onClick={(e) => handleWishlistToggle(e, product._id)}
                      className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    >
                      <div className="bg-white p-2 rounded-full shadow">
                        <FaHeart
                          className={`w-5 h-5 cursor-pointer ${
                            isWishlisted ? 'text-[#1C69D3]' : 'text-gray-700 hover:text-[#1557B0]'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Product Name and Category */}
                  <div className="flex justify-between items-center mb-1">
                    <h3 className="text-[16px] font-medium text-black">{product.name}</h3>
                    {product.category?.name && (
                      <span className="text-xs text-gray-700 bg-gray-100 px-2 py-1 rounded border border-gray-200 whitespace-nowrap">
                        {product.category.name}
                      </span>
                    )}
                  </div>

                  {/* Price and Description with Stock Status */}
                  <p className="text-black text-[16px] mb-2">Rs. {product.price}</p>
                  <div className="flex justify-between items-center">
                    <p className="text-gray-700 text-[16px] line-clamp-2">{product.description}</p>
                    <span className={`text-xs ${textColor} px-2 py-1 rounded whitespace-nowrap`}>
                      {text}
                    </span>
                  </div>
                </NavLink>
              );
            })}
          </div>
        </div>
      </section>

      <ToastContainer
        hideProgressBar
        theme="light"
        position="top-right"
        autoClose={3000}
        closeOnClick
        pauseOnHover
        draggable
        containerId="product-toast"
      />
    </>
  );
};

export default Product;