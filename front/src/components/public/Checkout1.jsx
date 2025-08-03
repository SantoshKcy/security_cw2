
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useRef, useState, useEffect } from 'react';
import { ShoppingCart } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import Footer from '../common/customer/Footer';
import Navbar from '../common/customer/Navbar';
import StripePaymentWrapper from './StripePayment';
import 'react-toastify/dist/ReactToastify.css';

const customerId = sessionStorage.getItem('userId'); // Using sessionStorage
const authToken = localStorage.getItem('authToken');
const refreshToken = localStorage.getItem('refreshToken'); // Assuming refreshToken is stored

export default function Checkout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const location = useLocation();
  const isProcessing = useRef(false);
  const [step, setStep] = useState(location.state?.step || 1);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [createdOrderId, setCreatedOrderId] = useState(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [isCsrfLoading, setIsCsrfLoading] = useState(true);
  const [isRefreshingToken, setIsRefreshingToken] = useState(false);
  const [shippingAddress, setShippingAddress] = useState({
    name: '',
    email: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
  });

  // Fetch CSRF token
  const fetchCsrfToken = async () => {
    try {
      console.log('Fetching CSRF token');
      const res = await axios.get('http://localhost:3000/api/v1/auth/csrf-token', {
        withCredentials: true,
      });
      console.log('CSRF token fetched:', res.data.csrfToken);
      setCsrfToken(res.data.csrfToken);
      setIsCsrfLoading(false);
      return res.data.csrfToken;
    } catch (err) {
      console.error('Failed to fetch CSRF token:', err);
      toast.error('Failed to initialize checkout. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'checkout-toast',
      });
      setIsCsrfLoading(false);
      throw err;
    }
  };

  // Refresh auth token
  const refreshAuthToken = async () => {
    if (isRefreshingToken) {
      console.log('Token refresh already in progress');
      return null;
    }
    setIsRefreshingToken(true);
    try {
      console.log('Attempting to refresh auth token'); // Line 63
      const res = await axios.post(
        'http://localhost:3000/api/v1/auth/refresh-token',
        { refreshToken }, // Send refreshToken in body
        {
          headers: {
            'X-CSRF-Token': csrfToken || '',
            'Content-Type': 'application/json',
          },
          withCredentials: true,
        }
      ); // Line 64
      console.log('Auth token refreshed:', res.data);
      localStorage.setItem('authToken', res.data.accessToken);
      localStorage.setItem('refreshToken', res.data.refreshToken || refreshToken);
      setIsRefreshingToken(false);
      return res.data.accessToken;
    } catch (err) {
      console.error('Failed to refresh auth token:', err); // Line 74
      setIsRefreshingToken(false);
      throw err;
    }
  };

  useEffect(() => {
    fetchCsrfToken();
  }, []);

  // Redirect to login if no authToken or customerId
  useEffect(() => {
    if (!authToken || !customerId) {
      console.error('No auth token or customerId found', { authToken, customerId });
      toast.error('Please log in to continue checkout.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'checkout-toast',
      });
      navigate('/login', { state: { from: location.pathname } });
    }
  }, [authToken, customerId, navigate, location.pathname]);

  // Fetch user data
  const { data: userData, isLoading: isUserLoading, error: userError } = useQuery({
    queryKey: ['user', customerId],
    queryFn: async () => {
      if (!csrfToken) {
        const newCsrfToken = await fetchCsrfToken();
        if (!newCsrfToken) throw new Error('CSRF token not available');
      }
      if (!authToken) throw new Error('Authentication token not available');
      if (!customerId) throw new Error('Customer ID not available');
      console.log('Fetching user data for customerId:', customerId, { authToken: authToken.substring(0, 10) + '...' }); // Line 110
      try {
        const res = await axios.get(`http://localhost:3000/api/v1/auth/${customerId}`, {
          headers: {
            'X-CSRF-Token': csrfToken,
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          withCredentials: true,
        });
        console.log('User data fetched successfully:', res.data.data);
        return res.data.data;
      } catch (error) {
        console.error('Fetch user error:', error.message, error.stack, { status: error.response?.status });
        if (error.response?.status === 401) {
          console.log('401 Unauthorized, attempting to refresh token'); // Line 122
          try {
            const newAccessToken = await refreshAuthToken();
            if (newAccessToken) {
              queryClient.invalidateQueries(['user', customerId]);
              return null; // Retry the query
            }
          } catch (refreshError) {
            throw new Error('Failed to refresh token');
          }
        }
        throw error;
      }
    },
    enabled: !!customerId && !!csrfToken && !!authToken && !isCsrfLoading && !isRefreshingToken,
    retry: 0, // Disable automatic retries to handle 401 manually
    onError: (error) => {
      console.error('Fetch user failed:', error.message, error.stack, { status: error.response?.status });
      toast.dismiss();
      if (error.message === 'Failed to refresh token' || error.response?.status === 401 || error.response?.status === 403) {
        toast.error('Session expired. Please log in again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'checkout-toast',
        });
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        sessionStorage.removeItem('userId');
        navigate('/login', { state: { from: location.pathname } });
      } else {
        toast.error(error.response?.data?.message || 'Failed to load user details. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'checkout-toast',
        });
      }
    },
  });

  // Fetch cart data
  const { data: cartFromAPI, isLoading: isCartLoading } = useQuery({
    queryKey: ['cart', customerId],
    queryFn: async () => {
      if (!csrfToken) {
        const newCsrfToken = await fetchCsrfToken();
        if (!newCsrfToken) throw new Error('CSRF token not available');
      }
      if (!authToken) throw new Error('Authentication token not available');
      if (!customerId) throw new Error('Customer ID not available');
      console.log('Fetching cart data for customerId:', customerId, { authToken: authToken.substring(0, 10) + '...' });
      try {
        const res = await axios.get(`http://localhost:3000/api/v1/cart/${customerId}`, {
          headers: {
            'X-CSRF-Token': csrfToken,
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          withCredentials: true,
        });
        console.log('Cart data fetched successfully:', res.data);
        return res.data || { customerId, products: [] };
      } catch (error) {
        console.error('Fetch cart error:', error.message, error.stack, { status: error.response?.status });
        if (error.response?.status === 401) {
          console.log('401 Unauthorized, attempting to refresh token');
          try {
            const newAccessToken = await refreshAuthToken();
            if (newAccessToken) {
              queryClient.invalidateQueries(['cart', customerId]);
              return null; // Retry the query
            }
          } catch (refreshError) {
            throw new Error('Failed to refresh token');
          }
        }
        throw error;
      }
    },
    enabled: !!customerId && !!csrfToken && !!authToken && !isCsrfLoading && !isRefreshingToken && !location.state?.cart,
    retry: 0,
    onError: (error) => {
      console.error('Fetch cart failed:', error.message, error.stack, { status: error.response?.status });
      toast.dismiss();
      if (error.message === 'Failed to refresh token' || error.response?.status === 401 || error.response?.status === 403) {
        toast.error('Session expired. Please log in again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'checkout-toast',
        });
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        sessionStorage.removeItem('userId');
        navigate('/login', { state: { from: location.pathname } });
      } else {
        toast.error(error.response?.data?.message || 'Failed to load cart details. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'checkout-toast',
        });
      }
    },
  });

  const cart = location.state?.cart || cartFromAPI;

  const getStockStatus = (quantity) => {
    const status = quantity === 0
      ? { text: 'Out of Stock', bg: 'bg-gray-100 border border-gray-200', textColor: 'text-[#E53E3E]' }
      : quantity <= 10
      ? { text: 'Low on Stock', bg: 'bg-gray-100 border border-gray-200', textColor: 'text-yellow-600' }
      : { text: 'In Stock', bg: 'bg-gray-100 border border-gray-200', textColor: 'text-green-600' };
    console.log(`Stock status for quantity ${quantity}:`, status);
    return status;
  };

  const clearCart = useMutation({
    mutationFn: async () => {
      if (!csrfToken) {
        const newCsrfToken = await fetchCsrfToken();
        if (!newCsrfToken) throw new Error('CSRF token not available');
      }
      if (!authToken) throw new Error('Authentication token not available');
      if (!customerId) throw new Error('Customer ID not available');
      console.log('Clearing cart for customerId:', customerId, { authToken: authToken.substring(0, 10) + '...' });
      return axios.delete(`http://localhost:3000/api/v1/cart/${customerId}`, {
        headers: {
          'X-CSRF-Token': csrfToken,
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      console.log('Cart cleared successfully');
      queryClient.invalidateQueries(['cart', customerId]);
    },
    onError: async (error) => {
      console.error('Clear cart failed:', error.message, error.stack, { status: error.response?.status });
      toast.dismiss();
      if (error.response?.status === 401) {
        console.log('401 Unauthorized, attempting to refresh token');
        try {
          const newAccessToken = await refreshAuthToken();
          if (newAccessToken) {
            clearCart.mutate();
            return;
          }
        } catch (refreshError) {
          toast.error('Session expired. Please log in again.', {
            autoClose: 3000,
            hideProgressBar: true,
            theme: 'light',
            containerId: 'checkout-toast',
          });
          localStorage.removeItem('authToken');
          localStorage.removeItem('refreshToken');
          sessionStorage.removeItem('userId');
          navigate('/login', { state: { from: location.pathname } });
        }
      } else if (error.response?.status === 403 && error.response?.data?.message === 'Invalid CSRF token') {
        try {
          await fetchCsrfToken();
          clearCart.mutate();
        } catch (err) {
          toast.error('Failed to refresh session. Please log in again.', {
            autoClose: 3000,
            hideProgressBar: true,
            theme: 'light',
            containerId: 'checkout-toast',
          });
          navigate('/login', { state: { from: location.pathname } });
        }
      } else {
        toast.error(error.response?.data?.message || 'Failed to clear cart.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'checkout-toast',
        });
      }
    },
  });

  const createOrder = useMutation({
    mutationFn: async ({ products, totalAmount, paymentMethod, shippingAddress }) => {
      if (!csrfToken) {
        const newCsrfToken = await fetchCsrfToken();
        if (!newCsrfToken) throw new Error('CSRF token not available');
      }
      if (!authToken) throw new Error('Authentication token not available');
      if (!customerId) throw new Error('Customer ID not available');
      console.log('Creating order with data:', { customerId, products, totalAmount, paymentMethod, shippingAddress });
      try {
        return await axios.post(
          'http://localhost:3000/api/v1/order',
          {
            customerId,
            products,
            totalAmount,
            paymentMethod,
            shippingAddress,
          },
          {
            headers: {
              'X-CSRF-Token': csrfToken,
              Authorization: `Bearer ${authToken}`,
              'Content-Type': 'application/json',
            },
            withCredentials: true,
          }
        );
      } catch (error) {
        if (error.response?.status === 401) {
          console.log('401 Unauthorized, attempting to refresh token');
          try {
            const newAccessToken = await refreshAuthToken();
            if (newAccessToken) {
              return axios.post(
                'http://localhost:3000/api/v1/order',
                {
                  customerId,
                  products,
                  totalAmount,
                  paymentMethod,
                  shippingAddress,
                },
                {
                  headers: {
                    'X-CSRF-Token': csrfToken,
                    Authorization: `Bearer ${newAccessToken}`,
                    'Content-Type': 'application/json',
                  },
                  withCredentials: true,
                }
              );
            }
          } catch (refreshError) {
            throw new Error('Failed to refresh token');
          }
        }
        throw error;
      }
    },
    onSuccess: (response) => {
      console.log('Order created successfully:', response.data);
      toast.dismiss();
      toast.success('Order placed successfully!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'checkout-toast',
      });
      clearCart.mutate();
      setCreatedOrderId(response.data.data._id);
      console.log('Set createdOrderId:', response.data.data._id);
      setStep(3);
    },
    onError: (error) => {
      console.error('Order creation failed:', error.message, error.stack, { status: error.response?.status });
      toast.dismiss();
      if (error.message === 'Failed to refresh token' || error.response?.status === 401 || error.response?.status === 403) {
        toast.error('Session expired. Please log in again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'checkout-toast',
        });
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        sessionStorage.removeItem('userId');
        navigate('/login', { state: { from: location.pathname } });
      } else {
        toast.error(error.response?.data?.message || `Failed to place order: ${error.message}`, {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'checkout-toast',
        });
      }
    },
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    console.log(`Input changed - ${name}: ${value}`);
    setShippingAddress((prev) => ({ ...prev, [name]: value }));
  };

  const handleNextStep = () => {
    console.log('Handling next step, current step:', step);
    if (step === 1) {
      const requiredFields = ['name', 'email', 'phone', 'street', 'city', 'state', 'postalCode'];
      const missingFields = requiredFields.filter((field) => !shippingAddress[field]);
      if (missingFields.length > 0) {
        console.error('Missing required fields:', missingFields);
        toast.dismiss();
        toast.error('Please fill in all required fields.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'checkout-toast',
        });
        return;
      }
      console.log('Shipping address validated:', shippingAddress);
    }
    setStep((prev) => {
      console.log('Advancing to step:', prev + 1);
      return prev + 1;
    });
  };

  const handlePlaceOrder = async () => {
    console.log('Attempting to place order, paymentMethod:', paymentMethod, { customerId, authToken: authToken?.substring(0, 10) + '...' });
    if (!customerId || !authToken) {
      console.error('No customerId or authToken found', { customerId, authToken });
      toast.dismiss();
      toast.error('Please log in to place an order.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'checkout-toast',
      });
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    if (!cart?.products?.length) {
      console.error('Cart is empty or invalid', { cart });
      toast.dismiss();
      toast.error('Your cart is empty.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'checkout-toast',
      });
      navigate('/cart');
      return;
    }

    if (isProcessing.current) {
      console.log('Order processing in progress, ignoring request');
      return;
    }
    isProcessing.current = true;

    const invalidItems = cart.products.filter((item) => !item.productId || !item.productId._id || item.quantity > item.productId.quantity);
    if (invalidItems.length > 0) {
      console.error('Invalid stock or product data for items:', invalidItems);
      toast.dismiss();
      toast.error(`Cannot place order. Invalid or insufficient stock for: ${invalidItems.map((item) => item.productId?.name || 'Unknown').join(', ')}.`, {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'checkout-toast',
      });
      isProcessing.current = false;
      return;
    }

    if (!csrfToken) {
      try {
        await fetchCsrfToken();
      } catch (err) {
        console.error('CSRF token not available');
        toast.dismiss();
        toast.error('Unable to process order. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'checkout-toast',
        });
        isProcessing.current = false;
        return;
      }
    }

    const products = cart.products.map((item) => ({
      productId: item.productId._id,
      quantity: item.quantity,
      selectedVariant: item.selectedVariant || {},
    }));

    const totalAmount =
      cart.products.reduce((acc, item) => acc + (item.productId?.price || 0) * item.quantity, 0) +
      500 +
      0.13 * cart.products.reduce((acc, item) => acc + (item.productId?.price || 0) * item.quantity, 0);
    console.log('Calculated totalAmount:', totalAmount);

    if (paymentMethod === 'Stripe') {
      console.log('Advancing to Stripe payment step (2.5)');
      setStep(2.5);
      isProcessing.current = false;
    } else {
      createOrder.mutate(
        {
          products,
          totalAmount,
          paymentMethod,
          shippingAddress,
        },
        {
          onSettled: () => {
            console.log('Order mutation settled');
            isProcessing.current = false;
          },
        }
      );
    }
  };

  if (isCartLoading && !cart || isCsrfLoading || isUserLoading || isRefreshingToken) {
    console.log('Loading state:', { isCartLoading, cart, isCsrfLoading, isUserLoading, isRefreshingToken });
    return (
      <div className="text-gray-700 font-inter p-10 bg-gray-100 text-center">
        Loading checkout...
      </div>
    );
  }

  if (userError || !cart || !Array.isArray(cart.products)) {
    console.log('Error or invalid data:', { userError, cart });
    return (
      <div className="text-red-600 font-inter p-10 bg-gray-100 text-center">
        {userError?.message === 'CSRF token not available' ||
        userError?.message === 'Customer ID not available' ||
        userError?.message === 'Authentication token not available'
          ? 'Initializing checkout... Please wait.'
          : userError?.response?.status === 401 || userError?.response?.status === 403
          ? 'Session expired. Please log in again.'
          : userError?.response?.data?.message || 'Failed to load checkout details. Please try again.'}
      </div>
    );
  }

  const cartItems = cart.products;
  const subtotal = cartItems.reduce((acc, item) => acc + (item.productId?.price || 0) * item.quantity, 0);
  const tax = subtotal * 0.13;
  const shipping = 500;
  const total = subtotal + tax + shipping;
  console.log('Order summary calculated:', { subtotal, tax, shipping, total });

  const orderSummary = (
    <div className="bg-white p-2 rounded space-y-4 h-fit text-sm text-gray-700 border border-gray-200">
      <h2 className="text-xl font-semibold text-black mb-4">Order Summary</h2>
      {cartItems.map((item, index) => {
        if (!item.productId || !item.productId._id) {
          console.warn('Invalid product data in cart:', item);
          return null; // Skip invalid items
        }
        const { text, bg, textColor } = getStockStatus(item.productId.quantity);
        return (
          <div key={index} className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Link to={`/product/${item.productId._id}`}>
                <img
                  src={`http://localhost:3000/uploads/${item.productId.image?.[0] || 'default.jpg'}`}
                  alt={item.productId.name || 'Product'}
                  className="w-12 h-12 object-cover rounded cursor-pointer"
                />
              </Link>
              <div>
                <p className="text-black">{item.productId.name || 'Unknown Product'}</p>
                <p className="text-xs text-gray-600">
                  Qty: {item.quantity}
                  {(item.selectedVariant?.material || item.selectedVariant?.color || item.selectedVariant?.dimensions) && (
                    <span>
                      {' | '}
                      {item.selectedVariant.material && `Material: ${item.selectedVariant.material} `}
                      {item.selectedVariant.color && `Color: ${item.selectedVariant.color} `}
                      {item.selectedVariant.dimensions && `Dimensions: ${item.selectedVariant.dimensions}`}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <span>Rs. {((item.productId?.price || 0) * item.quantity).toFixed(2)} (NPR)</span>
          </div>
        );
      })}
      <div className="flex justify-between">
        <span>Shipping</span>
        <span>Rs. {shipping.toFixed(2)} (NPR)</span>
      </div>
      <div className="flex justify-between">
        <span>Tax</span>
        <span>Rs. {tax.toFixed(2)} (NPR)</span>
      </div>
      <hr className="border-gray-200 my-2" />
      <div className="flex justify-between font-semibold text-black">
        <span>Total</span>
        <span>Rs. {total.toFixed(2)} (NPR)</span>
      </div>
    </div>
  );

  const ProgressIndicator = () => (
    <div className="flex items-center justify-between max-w-lg mx-auto mb-10">
      {[1, 2, 3].map((s, index) => (
        <div key={s} className="flex items-center w-full">
          <div
            className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-bold z-10 ${
              step >= s ? 'bg-[#1C69D3] text-white' : 'bg-gray-100 border border-gray-200 text-gray-600'
            }`}
          >
            {s}
          </div>
          {index < 2 && (
            <div className={`flex-grow h-0.5 ${step > s ? 'bg-[#1C69D3]' : 'bg-gray-200'}`}></div>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <>
      <Navbar />
      <div className="bg-gray-100 text-black px-6 md:px-10 py-10 font-inter min-h-screen">
        <h1 className="text-3xl font-bold mb-6 text-black">Checkout</h1>
        <ProgressIndicator />

        <div className="grid md:grid-cols-3 gap-10">
          <div className="md:col-span-2 space-y-6">
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold mb-4 text-black">Billing & Shipping Information</h2>
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  value={shippingAddress.name}
                  onChange={handleInputChange}
                  className="w-full p-3 bg-white border border-gray-200 rounded text-black"
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={shippingAddress.email}
                  onChange={handleInputChange}
                  className="w-full p-3 bg-white border border-gray-200 rounded text-black"
                />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  value={shippingAddress.phone}
                  onChange={handleInputChange}
                  className="w-full p-3 bg-white border border-gray-200 rounded text-black"
                />
                <input
                  type="text"
                  name="street"
                  placeholder="Street Address"
                  value={shippingAddress.street}
                  onChange={handleInputChange}
                  className="w-full p-3 bg-white border border-gray-200 rounded text-black"
                />
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    name="city"
                    placeholder="City"
                    value={shippingAddress.city}
                    onChange={handleInputChange}
                    className="p-3 bg-white border border-gray-200 rounded text-black"
                  />
                  <input
                    type="text"
                    name="state"
                    placeholder="State"
                    value={shippingAddress.state}
                    onChange={handleInputChange}
                    className="p-3 bg-white border border-gray-200 rounded text-black"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    name="postalCode"
                    placeholder="Postal Code"
                    value={shippingAddress.postalCode}
                    onChange={handleInputChange}
                    className="p-3 bg-white border border-gray-200 rounded text-black"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" className="form-checkbox text-[#1C69D3]" />
                  <label className="text-gray-700">Billing address same as shipping</label>
                </div>
                <button
                  onClick={handleNextStep}
                  className="bg-[#1C69D3] text-white px-6 py-2 rounded hover:bg-[#1557B0] transition-colors duration-200"
                  disabled={isUserLoading || isCartLoading || isCsrfLoading || isRefreshingToken}
                >
                  Continue to Payment
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold mb-4 text-black">Select Payment Method</h2>
                <label className="flex items-start gap-3 p-4 border rounded bg-white border-gray-200 cursor-pointer">
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => {
                      console.log('Selected payment method: COD');
                      setPaymentMethod('cod');
                    }}
                    className="text-[#1C69D3]"
                  />
                  <div>
                    <p className="font-semibold text-black">Cash on Delivery (COD)</p>
                    <p className="text-sm text-gray-600">Pay with cash upon delivery at your doorstep.</p>
                  </div>
                </label>
                <label className="flex items-start gap-3 p-4 border rounded bg-white border-gray-200 cursor-pointer">
                  <input
                    type="radio"
                    name="payment"
                    value="Stripe"
                    checked={paymentMethod === 'Stripe'}
                    onChange={() => {
                      console.log('Selected payment method: Stripe');
                      setPaymentMethod('Stripe');
                    }}
                    className="text-[#1C69D3]"
                  />
                  <div>
                    <p className="font-semibold text-black">Stripe</p>
                    <p className="text-sm text-gray-600">Pay securely using your credit or debit card via Stripe.</p>
                  </div>
                </label>
                <button
                  onClick={handlePlaceOrder}
                  className={`bg-[#1C69D3] w-[200px] text-white px-6 py-2 rounded hover:bg-[#1557B0] transition-colors duration-200 ${
                    isProcessing.current || isCsrfLoading || isRefreshingToken ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  disabled={isProcessing.current || isCsrfLoading || isRefreshingToken}
                >
                  {paymentMethod === 'Stripe' ? 'Next' : 'Place Order'}
                </button>
              </div>
            )}

            {step === 2.5 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold mb-4 text-black">Complete Payment with Stripe</h2>
                <StripePaymentWrapper
                  orderId={createdOrderId}
                  products={products}
                  totalAmount={total}
                  shippingAddress={shippingAddress}
                  paymentMethod={paymentMethod}
                  customerId={customerId}
                  setStep={setStep}
                  clearCart={clearCart.mutate}
                  csrfToken={csrfToken}
                  authToken={authToken}
                  fetchCsrfToken={fetchCsrfToken}
                />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4 text-center">
                <div className="bg-white p-6 rounded mt-6 text-left space-y-4 border border-gray-200">
                  <h2 className="text-2xl font-semibold text-black text-center">Thank you! Your order has been placed.</h2>
                  <hr className="border-gray-200" />
                  <p className="text-gray-700">
                    <strong>Order ID:</strong> {createdOrderId || 'Pending'}
                  </p>
                  <p className="text-gray-700">
                    <strong>Date:</strong> {new Date().toISOString().split('T')[0]}
                  </p>
                  <p className="text-gray-700">
                    <strong>Shipping Address:</strong> {shippingAddress.street}, {shippingAddress.city}, {shippingAddress.state}, {shippingAddress.postalCode}
                  </p>
                  <p className="text-gray-700">
                    <strong>Payment Method:</strong> {paymentMethod === 'cod' ? 'Cash on Delivery' : 'Stripe'}
                  </p>
                </div>
                <div className="mt-6 flex justify-center gap-4">
                  <button
                    onClick={() => {
                      console.log('Navigating to shop');
                      navigate('/shop');
                    }}
                    className="bg-[#1C69D3] text-white px-6 py-2 rounded hover:bg-[#1557B0] transition-colors duration-200"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="hidden md:block mt-14">{orderSummary}</div>
        </div>
      </div>
      <ToastContainer
        hideProgressBar
        theme="light"
        position="top-right"
        autoClose={3000}
        closeOnClick
        pauseOnHover
        draggable
        containerId="checkout-toast"
        limit={1}
      />
      <Footer />
    </>
  );
}
