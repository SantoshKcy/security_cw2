import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { FaSearch, FaTags } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const statusOptions = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const paymentOptions = ['Pending', 'Paid', 'Failed'];
const paymentMethodOptions = ['Stripe', 'cod'];

const AllOrders = () => {
  const [search, setSearch] = useState('');
  const [csrfToken, setCsrfToken] = useState('');
  const queryClient = useQueryClient();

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
        toast.error('Failed to initialize orders. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'all-orders-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch all orders
  const { data, isLoading, error } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      const res = await axios.get('http://localhost:3000/api/v1/order', {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      console.log('Fetched orders:', res.data.data); // Log orders for debugging
      return res.data;
    },
    enabled: !!csrfToken,
  });

  // Update order mutation
  const updateOrderMutation = useMutation({
    mutationFn: async ({ orderId, field, value }) => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      await axios.put(
        `http://localhost:3000/api/v1/order/${orderId}/status`,
        { [field]: value },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionStorage.getItem('token')}`,
            'X-CSRF-Token': csrfToken,
          },
          withCredentials: true,
        }
      );
    },
    onSuccess: (_, { orderId, field, value }) => {
      toast.success(`${field === 'orderStatus' ? 'Order status' : 'Payment status'} updated successfully.`, {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'all-orders-toast',
      });
      queryClient.setQueryData(['orders'], (oldData) => ({
        ...oldData,
        data: oldData.data.map((order) =>
          order._id === orderId ? { ...order, [field]: value } : order
        ),
      }));
    },
    onError: (error, { field }) => {
      console.error(`Failed to update ${field}:`, error);
      toast.error(error.response?.data?.message || `Failed to update ${field === 'orderStatus' ? 'order status' : 'payment status'}.`, {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'all-orders-toast',
      });
    },
  });

  const handleStatusUpdate = (orderId, field, value) => {
    updateOrderMutation.mutate({ orderId, field, value });
  };

  const filteredOrders = data?.data?.filter((order) => {
    const fullName = `${order.customerId?.fname || ''} ${order.customerId?.lname || ''}`;
    return (
      order._id.toLowerCase().includes(search.toLowerCase()) ||
      fullName.toLowerCase().includes(search.toLowerCase())
    );
  }) || [];

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending':
        return 'text-yellow-500';
      case 'Processing':
        return 'text-[#1C69D3]';
      case 'Shipped':
        return 'text-indigo-500';
      case 'Delivered':
        return 'text-green-600';
      case 'Cancelled':
        return 'text-[#E53E3E]';
      default:
        return 'text-gray-700';
    }
  };

  const getPaymentColor = (status) => {
    switch (status) {
      case 'Pending':
        return 'text-yellow-500';
      case 'Paid':
        return 'text-green-600';
      case 'Failed':
        return 'text-[#E53E3E]';
      default:
        return 'text-gray-700';
    }
  };

  const getPaymentMethodColor = (method) => {
    switch (method) {
      case 'Stripe':
        return 'text-purple-600';
      case 'cod':
        return 'text-orange-500';
      default:
        return 'text-gray-700';
    }
  };

  if (isLoading)
    return <div className="p-4 text-gray-700 font-inter">Loading...</div>;
  if (error)
    return (
      <div className="p-4 text-red-600 font-inter">
        {error.message === 'CSRF token not available'
          ? 'Initializing orders... Please wait.'
          : error.response?.data?.message || 'Error loading orders.'}
      </div>
    );

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen text-black">
      <div className="max-w-7xl mx-auto bg-white rounded-lg shadow-md p-6">
        <ToastContainer
          theme="light"
          hideProgressBar
          position="top-right"
          autoClose={3000}
          closeOnClick
          pauseOnHover
          draggable
          containerId="all-orders-toast"
        />
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-black flex items-center gap-2">
            <FaTags className="text-[#1C69D3]" /> All Orders ({filteredOrders.length})
          </h2>
          <div className="relative w-96">
            <input
              type="text"
              placeholder="Search by Order ID or Customer"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border border-gray-200 rounded-lg pl-10 pr-4 py-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            />
            <FaSearch className="absolute left-3 top-3 text-gray-600" />
          </div>
        </div>
        <table className="min-w-full text-sm border border-gray-200 rounded-lg">
          <thead className="bg-gray-100">
            <tr>
              <th className="py-3 px-4 border-b">SN</th>
              <th className="py-3 px-4 border-b">Order Date</th>
              <th className="py-3 px-4 border-b">Customer</th>
              <th className="py-3 px-4 border-b">Total</th>
              <th className="py-3 px-4 border-b">Product Details</th>
              <th className="py-3 px-4 border-b">Order Status</th>
              <th className="py-3 px-4 border-b">Payment Method</th>
              <th className="py-3 px-4 border-b">Payment Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order, index) => (
              <tr key={order._id} className="text-center">
                <td className="py-3 px-4 border-b">{index + 1}</td>
                <td className="py-3 px-4 border-b">{formatDate(order.orderDate)}</td>
                <td className="py-3 px-4 border-b">
                  <div>
                    {order.customerId
                      ? `${order.customerId.fname} ${order.customerId.lname}`
                      : 'Unknown'}
                  </div>
                  <div className="text-sm text-gray-600">{order.customerId?.email}</div>
                </td>
                <td className="py-3 px-4 border-b">Rs {order.totalAmount.toFixed(2)}</td>
                <td className="py-3 px-4 border-b text-left">
                  <ul className="list-disc pl-4 text-sm">
                    {order.products.map((item) => (
                      <li key={item._id}>
                        {item.productId?.name} x {item.quantity}
                      </li>
                    ))}
                  </ul>
                </td>
                <td className="py-3 px-4 border-b">
                  <select
                    value={order.orderStatus}
                    onChange={(e) =>
                      handleStatusUpdate(order._id, 'orderStatus', e.target.value)
                    }
                    className={`text-sm border border-gray-200 rounded px-2 py-1 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent ${getStatusColor(
                      order.orderStatus
                    )}`}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-4 border-b">
                  <span className={`text-sm ${getPaymentMethodColor(order.paymentMethod)}`}>
                    {order.paymentMethod === 'cod' ? 'Cash on Delivery' : order.paymentMethod}
                  </span>
                </td>
                <td className="py-3 px-4 border-b">
                  <select
                    value={order.paymentStatus}
                    onChange={(e) =>
                      handleStatusUpdate(order._id, 'paymentStatus', e.target.value)
                    }
                    className={`text-sm border border-gray-200 rounded px-2 py-1 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent ${getPaymentColor(
                      order.paymentStatus
                    )}`}
                  >
                    {paymentOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={8} className="py-4 text-center text-gray-600">
                  No orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AllOrders;
