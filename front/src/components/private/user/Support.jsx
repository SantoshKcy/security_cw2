import { MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const fetchFeedbacks = async (csrfToken) => {
  try {
    if (!csrfToken) {
      throw new Error('CSRF token not available');
    }
    const res = await axios.get('http://localhost:3000/api/v1/contact', {
      headers: {
        Authorization: `Bearer ${sessionStorage.getItem('token')}`,
        'X-CSRF-Token': csrfToken,
      },
      withCredentials: true,
    });
    return res.data.data;
  } catch (err) {
    console.error('Error fetching contacts:', err);
    throw err;
  }
};

const Support = () => {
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
        toast.error('Failed to initialize feedback. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'support-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch contacts using react-query
  const { data: feedbacks, isLoading, error } = useQuery({
    queryKey: ['feedbacks'],
    queryFn: () => fetchFeedbacks(csrfToken),
    enabled: !!csrfToken,
  });

  // Format date
  const formatDate = (isoDate) => {
    return new Date(isoDate).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (isLoading)
    return <div className="p-4 text-gray-700 font-inter text-center">Loading...</div>;
  if (error)
    return (
      <div className="p-4 text-red-600 font-inter text-center">
        {error.message === 'CSRF token not available'
          ? 'Initializing feedback... Please wait.'
          : error.response?.data?.message || 'Error loading feedback.'}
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
          containerId="support-toast"
        />
        <h2 className="text-xl font-semibold text-black mb-8 flex items-center space-x-2">
          <MessageCircle className="text-[#1C69D3] w-5 h-5" />
          <span>Customer Feedback</span>
        </h2>
        <table className="min-w-full bg-white rounded-lg overflow-hidden">
          <thead className="bg-gray-100">
            <tr>
              <th className="py-3 px-4 text-left">Name</th>
              <th className="py-3 px-4 text-left">Email</th>
              <th className="py-3 px-4 text-left">Phone</th>
              <th className="py-3 px-4 text-left">Message</th>
              <th className="py-3 px-4 text-left">Date</th>
            </tr>
          </thead>
          <tbody>
            {feedbacks?.length > 0 ? (
              feedbacks.map((fb) => (
                <tr key={fb._id} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4">{fb.firstName} {fb.lastName}</td>
                  <td className="py-3 px-4">{fb.email}</td>
                  <td className="py-3 px-4">{fb.phone}</td>
                  <td className="py-3 px-4">{fb.message}</td>
                  <td className="py-3 px-4">{formatDate(fb.createdAt)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="py-4 text-center text-gray-600">
                  No feedback found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Support;
