import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState, useRef } from 'react';
import { FaHeart } from 'react-icons/fa';
import { useParams, useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import Footer from '../common/customer/Footer';
import Navbar from '../common/customer/Navbar';
import 'react-toastify/dist/ReactToastify.css';
import { useQueryClient } from '@tanstack/react-query';

const customerId = sessionStorage.getItem('userId');

export default function ProductDetails() {
  const queryClient = useQueryClient();
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeImage, setActiveImage] = useState(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedDimension, setSelectedDimension] = useState('');
  const [csrfToken, setCsrfToken] = useState('');
  const [isCsrfLoading, setIsCsrfLoading] = useState(true);
  const isProcessing = useRef(false);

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
        toast.error('Failed to initialize product details. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'product-details-toast',
        });
        setIsCsrfLoading(false);
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch product details
  const { data: product, isLoading, error } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      console.log('Product ID from useParams:', id);
      const res = await axios.get(`http://localhost:3000/api/v1/product/${id}`, {
        headers: {
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      console.log('Product API response:', res.data);
      return res.data?.data || null;
    },
    enabled: !!csrfToken && !isCsrfLoading,
    onError: (err) => {
      console.error('Failed to fetch product:', err);
    },
  });

  const imageList = product?.image || [];
  const previewImage = activeImage || imageList[0];

  // Check wishlist status
  useEffect(() => {
    if (!customerId || !product || !product._id || !csrfToken) return;
    axios
      .get(`http://localhost:3000/api/v1/wishlist/check/${product._id}`, {
        params: { customerId },
        headers: {
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      })
      .then((res) => setIsWishlisted(res.data.isWishlisted))
      .catch((err) => {
        console.error('Wishlist check failed:', err);
        toast.error(err.response?.data?.message || 'Failed to check wishlist status.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'product-details-toast',
        });
      });
  }, [customerId, product?._id, csrfToken]);

  const getStockStatus = (quantity) => {
    if (quantity === 0) {
      return { text: 'Out of Stock', bg: 'bg-gray-100 border border-gray-200', textColor: 'text-[#E53E3E]' };
    } else if (quantity <= 10 && quantity > 0) {
      return { text: 'Low on Stock', bg: 'bg-gray-100 border border-gray-200', textColor: 'text-yellow-600' };
    } else {
      return { text: 'In Stock', bg: 'bg-gray-100 border border-gray-200', textColor: 'text-green-600' };
    }
  };

  const toggleWishlist = async () => {
    if (!customerId) {
      toast.dismiss();
      toast.error('Please log in to manage your wishlist.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (!csrfToken) {
      toast.dismiss();
      toast.error('Unable to process request. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (!product || !product._id) {
      toast.dismiss();
      toast.error('Product data is not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (isProcessing.current) return;
    isProcessing.current = true;

    try {
      if (isWishlisted) {
        await axios.delete(
          `http://localhost:3000/api/v1/wishlist/remove/${product._id}`,
          {
            params: { customerId },
            headers: {
              'X-CSRF-Token': csrfToken,
            },
            withCredentials: true,
          }
        );
        toast.dismiss();
        toast.info('Product removed from wishlist.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'product-details-toast',
        });
      } else {
        await axios.post(
          `http://localhost:3000/api/v1/wishlist/add`,
          {
            customerId,
            productId: product._id,
          },
          {
            headers: {
              'X-CSRF-Token': csrfToken,
            },
            withCredentials: true,
          }
        );
        toast.dismiss();
        toast.success('Product added to wishlist.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'product-details-toast',
        });
      }
      queryClient.invalidateQueries(['wishlistCount', customerId]);
      setIsWishlisted((prev) => !prev);
    } catch (err) {
      console.error('Toggle failed:', err);
      toast.dismiss();
      toast.error(err.response?.data?.message || 'Could not update wishlist.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
    } finally {
      isProcessing.current = false;
    }
  };

  const handleQuantityChange = (type) => {
    if (!product || isProcessing.current) return;

    isProcessing.current = true;
    setQuantity((prev) => {
      if (type === 'increase') {
        if (prev >= product.quantity) {
          toast.dismiss();
          toast.error(`Cannot add more. Only ${product.quantity} items in stock.`, {
            autoClose: 3000,
            hideProgressBar: true,
            theme: 'light',
            containerId: 'product-details-toast',
          });
          isProcessing.current = false;
          return prev;
        }
        isProcessing.current = false;
        return prev + 1;
      }
      if (type === 'decrease' && prev > 1) {
        isProcessing.current = false;
        return prev - 1;
      }
      isProcessing.current = false;
      return prev;
    });
  };

  const addToCart = async () => {
    if (!customerId) {
      toast.dismiss();
      toast.error('Please log in first!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (!csrfToken) {
      toast.dismiss();
      toast.error('Unable to process request. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (!product || !product._id) {
      toast.dismiss();
      toast.error('Product data is not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (product.quantity === 0) {
      toast.dismiss();
      toast.error('Cannot add to cart. Product is out of stock.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (
      (product.variants?.materials?.length > 0 && !selectedMaterial) ||
      (product.variants?.colors?.length > 0 && !selectedColor) ||
      (product.variants?.dimensions?.length > 0 && !selectedDimension)
    ) {
      toast.dismiss();
      toast.error('Please select all variant options!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (isProcessing.current) return;
    isProcessing.current = true;

    try {
      await axios.post(
        'http://localhost:3000/api/v1/cart/',
        {
          customerId,
          productId: product._id,
          quantity,
          selectedVariant: {
            material: selectedMaterial,
            color: selectedColor,
            dimensions: selectedDimension,
          },
        },
        {
          headers: {
            'X-CSRF-Token': csrfToken,
          },
          withCredentials: true,
        }
      );
      toast.dismiss();
      toast.success('Product added to cart!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      queryClient.invalidateQueries(['cartCount', customerId]);
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast.dismiss();
      toast.error(error.response?.data?.message || 'Failed to add to cart.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
    } finally {
      isProcessing.current = false;
    }
  };

  const handleBuyNow = () => {
    if (!customerId) {
      toast.dismiss();
      toast.error('Please log in first!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (!csrfToken) {
      toast.dismiss();
      toast.error('Unable to process request. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (!product || !product._id) {
      toast.dismiss();
      toast.error('Product data is not available. Please try again.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (product.quantity === 0) {
      toast.dismiss();
      toast.error('Cannot buy. Product is out of stock.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (
      (product.variants?.materials?.length > 0 && !selectedMaterial) ||
      (product.variants?.colors?.length > 0 && !selectedColor) ||
      (product.variants?.dimensions?.length > 0 && !selectedDimension)
    ) {
      toast.dismiss();
      toast.error('Please select all variant options!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'product-details-toast',
      });
      return;
    }
    if (isProcessing.current) return;
    isProcessing.current = true;

    const cartData = {
      products: [
        {
          productId: product._id,
          quantity,
          selectedVariant: {
            material: selectedMaterial,
            color: selectedColor,
            dimensions: selectedDimension,
          },
        },
      ],
    };
    navigate('/checkout', { state: { step: 1, cart: cartData } });
    isProcessing.current = false;
  };

  if (isLoading || isCsrfLoading)
    return (
      <div className="text-gray-700 font-inter p-10 bg-gray-100 text-center">
        Loading product...
      </div>
    );
  if (error)
    return (
      <div className="text-red-600 font-inter p-10 bg-gray-100 text-center">
        {error.message === 'CSRF token not available'
          ? 'Initializing product details... Please wait.'
          : error.response?.data?.message || 'Failed to load product.'}
      </div>
    );

  if (!product) {
    return (
      <div className="text-red-600 font-inter p-10 bg-gray-100 text-center">
        Product not found.
      </div>
    );
  }

  const { text, bg, textColor } = getStockStatus(product.quantity);

  return (
    <>
      <Navbar />
      <div className="bg-gray-100 text-black px-6 md:px-10 py-10 font-inter min-h-screen">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
          <div className="relative sticky top-20 self-start">
            <div className="relative w-full h-[400px] rounded overflow-hidden group">
              <img
                src={`http://localhost:3000/uploads/${previewImage || 'default.jpg'}`}
                alt={product.name}
                className="w-full h-full object-cover rounded transition duration-300 group-hover:scale-105"
              />
              <button
                onClick={toggleWishlist}
                className={`absolute top-3 right-3 p-2 rounded-full transition ${
                  isWishlisted
                    ? 'bg-gray-100 border border-gray-200 text-[#1C69D3]'
                    : 'bg-gray-100 border border-gray-200 text-gray-700 hover:text-[#1C69D3]'
                }`}
              >
                <FaHeart className="w-5 h-5" />
              </button>
            </div>
            <div className="flex space-x-2 mt-4">
              {imageList.slice(0, 4).map((img, i) => (
                <img
                  key={i}
                  onClick={() => setActiveImage(img)}
                  src={`http://localhost:3000/uploads/${img}`}
                  alt={`Thumbnail ${i + 1}`}
                  className={`w-16 h-16 object-cover rounded border-2 cursor-pointer ${
                    previewImage === img ? 'border-[#1C69D3]' : 'border-gray-200'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h1 className="text-3xl font-bold text-black">{product.name}</h1>
              {product.category?.name && (
                <span className={`text-xs text-gray-700 ${bg} px-2 py-1 rounded whitespace-nowrap`}>
                  {product.category.name}
                </span>
              )}
            </div>
            <p className="text-[#1C69D3] text-2xl font-semibold">Rs. {product.price}</p>

            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-black">Description</h3>
              <div className="flex justify-between items-center">
                <p className="text-gray-700 text-[18px]">{product.description}</p>
                <span className={`text-xs ${textColor} ${bg} px-2 py-1 rounded whitespace-nowrap`}>
                  {text}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-black">Compatibility</h3>
              {product.compatibilities && product.compatibilities.length > 0 ? (
                product.compatibilities.map((compat, index) => (
                  <p key={index} className="text-gray-700 text-[18px]">
                    Compatible with: {compat.make?.name || 'Unknown make'},{' '}
                    {compat.model?.name || 'Unknown model'},{' '}
                    {compat.years?.map((year) => year.year).join(', ') || 'Unknown years'}
                  </p>
                ))
              ) : (
                <p className="text-gray-600 text-[18px]">No compatibility information available.</p>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-black">Brand & Warranty</h3>
              <p className="text-gray-700 text-[18px]">{product.brand?.name || 'No brand'}</p>
              <p className="text-gray-700 text-[17px]">
                Warranty: {product.warranty ? `${product.warranty} months` : 'No warranty'}
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-black">Variant</h3>

              {product.variants?.materials?.length > 0 && (
                <div>
                  <h4 className="text-[17px] font-medium mb-1 text-black">Materials</h4>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.materials.map((mat, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedMaterial(mat)}
                        className={`px-3 py-1 rounded text-black ${
                          selectedMaterial === mat
                            ? 'bg-[#1C69D3] text-white'
                            : 'bg-gray-100 border border-gray-200 hover:bg-[#1557B0] hover:text-white'
                        }`}
                      >
                        {mat}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.variants?.colors?.length > 0 && (
                <div>
                  <h4 className="text-[17px] font-medium mb-1 text-black">Color Options</h4>
                  <div className="flex flex-wrap gap-3">
                    {product.variants.colors.map((color, i) => (
                      <div
                        key={i}
                        title={color}
                        onClick={() => setSelectedColor(color)}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          selectedColor === color ? 'border-[#1C69D3]' : 'border-gray-200'
                        }`}
                        style={{ backgroundColor: color.toLowerCase() }}
                      ></div>
                    ))}
                  </div>
                </div>
              )}

              {product.variants?.dimensions?.length > 0 && (
                <div>
                  <h4 className="text-[17px] font-medium mb-1 text-black">Dimensions</h4>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.dimensions.map((dim, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedDimension(dim)}
                        className={`px-3 py-1 rounded text-black ${
                          selectedDimension === dim
                            ? 'bg-[#1C69D3] text-white'
                            : 'bg-gray-100 border border-gray-200 hover:bg-[#1557B0] hover:text-white'
                        }`}
                      >
                        {dim}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-6">
              <div className="flex items-center border border-gray-200 rounded-md">
                <button
                  className={`bg-gray-100 text-gray-800 px-5 py-2 rounded-l-md hover:bg-gray-200 ${
                    quantity <= 1 ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  onClick={() => handleQuantityChange('decrease')}
                  disabled={quantity <= 1}
                >
                  -
                </button>
                <span className="w-12 h-10 flex items-center justify-center text-lg font-medium text-black">
                  {quantity}
                </span>
                <button
                  className={`bg-gray-100 text-gray-800 px-5 py-2 rounded-r-md hover:bg-gray-200 ${
                    product && quantity >= product.quantity ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  onClick={() => handleQuantityChange('increase')}
                  disabled={product && quantity >= product.quantity}
                >
                  +
                </button>
              </div>
              <button
                className={`bg-[#1C69D3] w-[140px] text-white text-[17px] px-6 py-2 rounded-md hover:bg-[#1557B0] ${
                  product && product.quantity === 0 ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                onClick={addToCart}
                disabled={product && product.quantity === 0}
              >
                Add to Cart
              </button>
              <button
                className={`bg-[#1C69D3] w-[140px] text-white text-[17px] px-6 py-2 rounded-md hover:bg-[#1557B0] ${
                  product && product.quantity === 0 ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                onClick={handleBuyNow}
                disabled={product && product.quantity === 0}
              >
                Buy Now
              </button>
            </div>
          </div>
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
        containerId="product-details-toast"
      />
      <Footer />
    </>
  );
}