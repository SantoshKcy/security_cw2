
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useRef, useEffect, useState } from 'react';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import Footer from '../common/customer/Footer';
import Navbar from '../common/customer/Navbar';
import 'react-toastify/dist/ReactToastify.css';

const customerId = sessionStorage.getItem('userId'); // Changed to sessionStorage to match Product/ProductDetails
const authToken = localStorage.getItem('authToken');

export default function Cart() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isProcessing = useRef(false);
  const [csrfToken, setCsrfToken] = useState('');
  const [isCsrfLoading, setIsCsrfLoading] = useState(true);

  // Fetch CSRF token on mount
  useEffect(() => {
    const fetchCsrfToken = async () => {
      try {
        const res = await axios.get('http://localhost:3000/api/v1/auth/csrf-token', {
          withCredentials: true,
        });
        setCsrfToken(res.data.csrfToken);
        setIsCsrfLoading(false);
      } catch (err) {
        console.error('Failed to fetch CSRF token:', err);
        toast.error('Failed to initialize cart. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'cart-toast',
        });
        setIsCsrfLoading(false);
      }
    };
    fetchCsrfToken();
  }, []);

  // Redirect to login if no authToken or customerId
  useEffect(() => {
    if (!authToken || !customerId) {
      console.error('No auth token or customer ID found, redirecting to login');
      toast.error('Please log in to view your cart.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'cart-toast',
      });
      navigate('/login', { state: { from: '/cart' } });
    }
  }, [navigate, authToken, customerId]);

  // Fetch cart
  const { data: cart, isLoading, error } = useQuery({
    queryKey: ['cart', customerId],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      if (!authToken) throw new Error('Authentication token not available');
      if (!customerId) throw new Error('Customer ID not available');
      const res = await axios.get(`http://localhost:3000/api/v1/cart/${customerId}`, {
        headers: {
          'X-CSRF-Token': csrfToken,
          Authorization: `Bearer ${authToken}`,
        },
        withCredentials: true,
      });
      console.log('Cart API response:', res.data);
      return res.data || { customerId, products: [] };
    },
    enabled: !!customerId && !!csrfToken && !!authToken && !isCsrfLoading,
    onError: (err) => {
      console.error('Failed to fetch cart:', err);
      toast.dismiss();
      if (err.response?.status === 401) {
        toast.error('Session expired. Please log in again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'cart-toast',
        });
        navigate('/login', { state: { from: '/cart' } });
      } else {
        toast.error(err.response?.data?.message || 'Failed to load cart.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'cart-toast',
        });
      }
    },
  });

  // Determine stock status and styling
  const getStockStatus = (quantity) => {
    if (quantity === 0) {
      return { text: 'Out of Stock', bg: 'bg-gray-100 border border-gray-200', textColor: 'text-[#E53E3E]' };
    } else if (quantity <= 10 && quantity > 0) {
      return { text: 'Low on Stock', bg: 'bg-gray-100 border border-gray-200', textColor: 'text-yellow-600' };
    } else {
      return { text: 'In Stock', bg: 'bg-gray-100 border border-gray-200', textColor: 'text-green-600' };
    }
  };

  // Update quantity mutation
  const updateQuantity = useMutation({
    mutationFn: async ({ productId, quantity, selectedVariant }) => {
      if (!csrfToken) throw new Error('CSRF token not available');
      if (!authToken) throw new Error('Authentication token not available');
      if (!productId) throw new Error('Product ID is missing');
      if (quantity <= 0) {
        throw new Error('Quantity must be at least 1');
      }
      return axios.put(
        'http://localhost:3000/api/v1/cart',
        {
          customerId,
          productId,
          quantity,
          selectedVariant: selectedVariant || {},
        },
        {
          headers: {
            'X-CSRF-Token': csrfToken,
            Authorization: `Bearer ${authToken}`,
          },
          withCredentials: true,
        }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['cart', customerId]);
      toast.dismiss();
      toast.success('Cart updated successfully!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'cart-toast',
      });
    },
    onError: (error) => {
      console.error('Update quantity failed:', error);
      toast.dismiss();
      if (error.response?.status === 401) {
        toast.error('Session expired. Please log in again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'cart-toast',
        });
        navigate('/login', { state: { from: '/cart' } });
      } else {
        toast.error(error.response?.data?.message || 'Failed to update cart quantity.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'cart-toast',
        });
      }
    },
  });

  // Remove item mutation
  const removeItem = useMutation({
    mutationFn: async ({ productId, selectedVariant }) => {
      if (!csrfToken) throw new Error('CSRF token not available');
      if (!authToken) throw new Error('Authentication token not available');
      if (!productId) throw new Error('Product ID is missing');
      return axios.delete(`http://localhost:3000/api/v1/cart/remove/${productId}`, {
        params: {
          customerId,
          variantKey: JSON.stringify(selectedVariant || {}),
        },
        headers: {
          'X-CSRF-Token': csrfToken,
          Authorization: `Bearer ${authToken}`,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['cart', customerId]);
      toast.dismiss();
      toast.info('Item removed from cart.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'cart-toast',
      });
    },
    onError: (error) => {
      console.error('Remove item failed:', error);
      toast.dismiss();
      if (error.response?.status === 401) {
        toast.error('Session expired. Please log in again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'cart-toast',
        });
        navigate('/login', { state: { from: '/cart' } });
      } else {
        toast.error(error.response?.data?.message || 'Failed to remove item from cart.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'cart-toast',
        });
      }
    },
  });

  // Clear cart mutation
  const clearCart = useMutation({
    mutationFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      if (!authToken) throw new Error('Authentication token not available');
      return axios.delete(`http://localhost:3000/api/v1/cart/${customerId}`, {
        headers: {
          'X-CSRF-Token': csrfToken,
          Authorization: `Bearer ${authToken}`,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['cart', customerId]);
      toast.dismiss();
      toast.info('Cart cleared successfully.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'cart-toast',
      });
    },
    onError: (error) => {
      console.error('Clear cart failed:', error);
      toast.dismiss();
      if (error.response?.status === 401) {
        toast.error('Session expired. Please log in again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'cart-toast',
        });
        navigate('/login', { state: { from: '/cart' } });
      } else {
        toast.error(error.response?.data?.message || 'Failed to clear cart.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'cart-toast',
        });
      }
    },
  });

  const handleQuantityChange = (item, type) => {
    if (isProcessing.current) return;
    isProcessing.current = true;

    const newQuantity = type === 'increase' ? item.quantity + 1 : item.quantity - 1;

    if (type === 'increase' && newQuantity > item.productId.quantity) {
      toast.dismiss();
      toast.error(`Cannot add more. Only ${item.productId.quantity} items in stock.`, {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'cart-toast',
      });
      isProcessing.current = false;
      return;
    }

    if (newQuantity < 1) {
      isProcessing.current = false;
      return;
    }

    updateQuantity.mutate(
      {
        productId: item.productId._id,
        quantity: newQuantity,
        selectedVariant: item.selectedVariant,
      },
      {
        onSettled: () => {
          isProcessing.current = false;
        },
      }
    );
  };

  const handleProceedToCheckout = () => {
    if (!customerId || !authToken) {
      toast.dismiss();
      toast.error('Please log in to proceed to checkout.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'cart-toast',
      });
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }

    if (!cart?.products?.length) {
      toast.dismiss();
      toast.error('Your cart is empty.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'cart-toast',
      });
      return;
    }

    navigate('/checkout', { state: { cart } });
  };

  if (isLoading || isCsrfLoading)
    return (
      <div className="text-gray-700 font-inter p-10 bg-gray-100 text-center">
        Loading cart...
      </div>
    );

  if (error)
    return (
      <div className="text-red-600 font-inter p-10 bg-gray-100 text-center">
        {error.message === 'CSRF token not available' || error.message === 'Authentication token not available' || error.message === 'Customer ID not available'
          ? 'Initializing cart... Please wait.'
          : error.response?.data?.message || 'Failed to load cart.'}
      </div>
    );

  if (!cart || !Array.isArray(cart.products)) {
    return (
      <div className="text-red-600 font-inter p-10 bg-gray-100 text-center">
        Invalid cart data received. Please try again later.
      </div>
    );
  }

  const cartItems = cart.products;
  const subtotal = cartItems.reduce((acc, item) => acc + (item.productId?.price || 0) * item.quantity, 0);
  const tax = subtotal * 0.13;
  const shipping = 500;
  const total = subtotal + tax + shipping;

  return (
    <>
      <Navbar />
      <div className="bg-gray-100 text-black px-6 md:px-10 py-10 font-inter min-h-screen">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1 text-black">Your Cart</h1>
          <nav className="text-sm text-gray-700 mb-4">
            <Link to="/" className="hover:text-[#1C69D3] transition-colors duration-200">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-black">Cart</span>
          </nav>
        </div>

        {cartItems.length > 0 ? (
          <div className="grid md:grid-cols-3 gap-10">
            <div className="md:col-span-2 space-y-6">
              {cartItems.map((item, index) => {
                if (!item.productId || !item.productId._id) {
                  console.warn('Invalid product data in cart:', item);
                  return null; // Skip invalid items
                }
                const { text, bg, textColor } = getStockStatus(item.productId.quantity);
                return (
                  <div key={index} className="bg-white p-4 rounded flex items-center gap-4 border border-gray-200">
                    <Link to={`/product/${item.productId._id}`}>
                      <img
                        src={`http://localhost:3000/uploads/${item.productId.image?.[0] || 'default.jpg'}`}
                        alt={item.productId.name || 'Product'}
                        className="w-24 h-24 object-cover rounded cursor-pointer"
                      />
                    </Link>
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <h3 className="text-lg font-semibold text-black">{item.productId.name || 'Unknown Product'}</h3>
                        <span className={`text-xs ${textColor} ${bg} px-2 py-1 rounded whitespace-nowrap`}>
                          {text}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-700">
                        <span>Price: Rs. {(item.productId.price || 0).toFixed(2)}</span>
                        <span className="flex items-center gap-2">
                          Qty:
                          <button
                            onClick={() => handleQuantityChange(item, 'decrease')}
                            className={`p-1 bg-gray-100 rounded hover:bg-gray-200 ${
                              item.quantity <= 1 ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="w-4 h-4 text-gray-700" />
                          </button>
                          <input
                            type="number"
                            min="1"
                            readOnly
                            value={item.quantity}
                            className="w-12 p-1 bg-white border border-gray-200 rounded text-black text-center"
                          />
                          <button
                            onClick={() => handleQuantityChange(item, 'increase')}
                            className={`p-1 bg-gray-100 rounded hover:bg-gray-200 ${
                              item.quantity >= item.productId.quantity ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                            disabled={item.quantity >= item.productId.quantity}
                          >
                            <Plus className="w-4 h-4 text-gray-700" />
                          </button>
                        </span>
                        <span>Total: Rs. {((item.productId.price || 0) * item.quantity).toFixed(2)}</span>
                      </div>
                      {(item.selectedVariant?.material || item.selectedVariant?.color || item.selectedVariant?.dimensions) && (
                        <div className="text-sm text-gray-600 mt-2">
                          {item.selectedVariant.material && <span>Material: {item.selectedVariant.material} | </span>}
                          {item.selectedVariant.color && <span>Color: {item.selectedVariant.color} | </span>}
                          {item.selectedVariant.dimensions && <span>Dimensions: {item.selectedVariant.dimensions}</span>}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => removeItem.mutate({ productId: item.productId._id, selectedVariant: item.selectedVariant })}
                      className="text-gray-700 hover:text-[#1557B0] transition-colors duration-200"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                );
              })}
              <button
                onClick={() => {
                  if (!isProcessing.current) {
                    isProcessing.current = true;
                    clearCart.mutate(null, {
                      onSettled: () => {
                        isProcessing.current = false;
                      },
                    });
                  }
                }}
                className="bg-[#1C69D3] hover:bg-[#1557B0] text-white py-2 px-4 rounded transition-colors duration-200"
              >
                Clear Cart
              </button>
            </div>

            <div className="bg-white p-6 rounded space-y-4 h-fit border border-gray-200">
              <h2 className="text-xl font-semibold text-black">Cart Summary</h2>
              <div className="text-[16px] text-gray-700 space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>Rs. {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Tax (13%)</span>
                  <span>Rs. {tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>Rs. {shipping.toFixed(2)}</span>
                </div>
                <hr className="border-gray-200 my-2" />
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>Rs. {total.toFixed(2)}</span>
                </div>
              </div>
              <div className="justify-center flex items-center mt-4">
                <button
                  onClick={handleProceedToCheckout}
                  className={`bg-[#1C69D3] w-[200px] py-2 text-white rounded flex items-center justify-center gap-2 hover:bg-[#1557B0] transition-colors duration-200 ${
                    cartItems.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  disabled={cartItems.length === 0}
                >
                  <ShoppingCart className="w-5 h-5" />
                  <span>Proceed to Checkout</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-600 font-inter py-20">
            <ShoppingCart className="mx-auto mb-4 w-12 h-12 text-gray-600" />
            <p className="text-xl font-semibold mb-2 text-black">Your cart is empty</p>
            <p className="text-sm text-gray-600">Looks like you haven’t added any items yet.</p>
            <button
              onClick={() => navigate('/shop')}
              className="mt-6 bg-[#1C69D3] text-white px-6 py-2 rounded hover:bg-[#1557B0] transition-colors duration-200"
            >
              Browse Products
            </button>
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
        containerId="cart-toast"
        limit={1}
      />
      <Footer />
    </>
  );
}
