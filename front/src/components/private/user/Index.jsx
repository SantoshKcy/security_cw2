import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { confirmAlert } from 'react-confirm-alert';
import 'react-confirm-alert/src/react-confirm-alert.css';
import { FaSearch, FaTrash, FaUser } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const fetchCustomers = async (csrfToken) => {
  try {
    const token = sessionStorage.getItem('token');
    if (!csrfToken) {
      throw new Error('CSRF token not available');
    }
    const response = await axios.get('http://localhost:3000/api/v1/auth/getCustomers', {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-CSRF-Token': csrfToken,
      },
      withCredentials: true,
    });

    if (response.data.success) {
      return response.data.data;
    } else {
      throw new Error('Failed to fetch customers');
    }
  } catch (error) {
    console.error('Error fetching customers:', error);
    throw error;
  }
};

const User = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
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
        toast.error('Failed to initialize customers. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'user-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch customers using react-query
  const { data: customers, isLoading, error } = useQuery({
    queryKey: ['CUSTOMERS'],
    queryFn: () => fetchCustomers(csrfToken),
    enabled: !!csrfToken,
  });

  // Filter customers based on search input
  const filteredCustomers = customers
    ? customers.filter((customer) =>
        `${customer.fname} ${customer.lname}`.toLowerCase().includes(search.toLowerCase())
      )
    : [];

  // Delete customer mutation
  const deleteMutation = useMutation({
    mutationFn: async (customerId) => {
      if (!csrfToken) {
        throw new Error('CSRF token not available');
      }
      await axios.delete(`http://localhost:3000/api/v1/auth/${customerId}`, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      toast.success('Customer deleted successfully.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'user-toast',
      });
      queryClient.invalidateQueries(['CUSTOMERS']);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to delete customer.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'user-toast',
      });
    },
  });

  // Handle delete with confirmation
  const handleDelete = (customerId) => {
    confirmAlert({
      title: 'Confirm Delete',
      message: 'Are you sure you want to delete this customer?',
      buttons: [
        {
          label: 'Yes',
          onClick: () => deleteMutation.mutate(customerId),
        },
        {
          label: 'No',
        },
      ],
    });
  };

  if (isLoading)
    return <p className="p-4 text-gray-700 font-inter text-center">Loading...</p>;
  if (error)
    return (
      <p className="p-4 text-red-600 font-inter text-center">
        {error.message === 'CSRF token not available'
          ? 'Initializing customers... Please wait.'
          : error.response?.data?.message || 'Error fetching customers.'}
      </p>
    );

  return (
    <div className="p-4 bg-gray-100 font-inter min-h-screen text-black">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-6">
        <ToastContainer
          theme="light"
          hideProgressBar
          position="top-right"
          autoClose={3000}
          closeOnClick
          pauseOnHover
          draggable
          containerId="user-toast"
        />
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-black flex items-center space-x-2">
            <FaUser className="text-[#1C69D3]" />
            <span>User Details ({filteredCustomers?.length || 0})</span>
          </h2>
          <div className="relative w-96">
            <input
              type="text"
              placeholder="Search by Name..."
              className="border border-gray-200 rounded-lg pl-10 pr-4 py-2 w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <FaSearch className="absolute left-3 top-3 text-gray-600" />
          </div>
        </div>
        <table className="min-w-full text-black bg-white rounded-lg overflow-hidden">
          <thead className="bg-gray-100 text-center text-black">
            <tr>
              <th className="py-3 px-4 text-center">Name</th>
              <th className="py-3 px-4 text-center">Email</th>
              <th className="py-3 px-4 text-center">Phone</th>
              <th className="py-3 px-4 text-center">Role</th>
              <th className="py-3 px-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredCustomers.length > 0 ? (
              filteredCustomers.map((customer) => (
                <tr
                  key={customer._id}
                  className="border-b text-[15px] text-black text-center hover:bg-gray-50"
                >
                  <td className="py-3 px-4">{`${customer.fname} ${customer.lname}`}</td>
                  <td className="py-3 px-4">{customer.email}</td>
                  <td className="py-3 px-4">{customer.phone}</td>
                  <td className="py-3 px-4">{customer.role}</td>
                  <td className="py-3 px-4">
                    <div className="flex justify-center gap-4">
                      <button
                        className="text-[#E53E3E] hover:text-[#C53030]"
                        onClick={() => handleDelete(customer._id)}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="py-4 text-center text-gray-600">
                  No customers found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default User;
