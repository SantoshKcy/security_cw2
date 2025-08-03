import { useMutation, useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState } from 'react';
import Select from 'react-select';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function AddProduct() {
  const [dimensions, setDimensions] = useState([]);
  const [product, setProduct] = useState({
    name: '',
    description: '',
    category: '',
    subcategory: '',
    materials: [],
    colors: [],
    dimensions: [],
    price: '',
    quantity: '',
    brand: '',
    warranty: '',
    tags: [],
    images: [],
  });
  const [errors, setErrors] = useState({});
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
        toast.error('Failed to initialize product form. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'add-product-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  const materialOptions = [
    { value: 'Aluminum Alloy', label: 'Aluminum Alloy' },
    { value: 'ABS Plastic', label: 'ABS Plastic' },
    { value: 'Polycarbonate', label: 'Polycarbonate' },
    { value: 'Tempered Glass', label: 'Tempered Glass' },
    { value: 'Silicone', label: 'Silicone' },
    { value: 'Stainless Steel', label: 'Stainless Steel' },
    { value: 'Magnesium Alloy', label: 'Magnesium Alloy' },
    { value: 'Carbon Fiber', label: 'Carbon Fiber' },
    { value: 'TPU', label: 'TPU (Thermoplastic Polyurethane)' },
    { value: 'Rubber', label: 'Rubber' },
    { value: 'LED Components', label: 'LED Components' },
    { value: 'Acrylic', label: 'Acrylic' },
    { value: 'Copper', label: 'Copper' },
    { value: 'Graphene', label: 'Graphene' },
  ];
  

  const colorsList = [
    { value: 'Matte Black', label: 'Matte Black', color: '#1C1C1C' },
    { value: 'Gloss Black', label: 'Gloss Black', color: '#0A0A0A' },
    { value: 'Gunmetal Grey', label: 'Gunmetal Grey', color: '#4B4B4B' },
    { value: 'Space Grey', label: 'Space Grey', color: '#505050' },
    { value: 'Silver', label: 'Silver', color: '#C0C0C0' },
    { value: 'Arctic White', label: 'Arctic White', color: '#F9F9F9' },
    { value: 'Electric Blue', label: 'Electric Blue', color: '#007BFF' },
    { value: 'Neon Green', label: 'Neon Green', color: '#39FF14' },
    { value: 'Crimson Red', label: 'Crimson Red', color: '#DC143C' },
    { value: 'Rose Gold', label: 'Rose Gold', color: '#B76E79' },
    { value: 'Copper', label: 'Copper', color: '#B87333' },
    { value: 'Transparent', label: 'Transparent', color: '#EDEDED' },
  ];
  

  const customColorOption = ({ data, innerRef, innerProps }) => (
    <div ref={innerRef} {...innerProps} className="flex items-center gap-2 p-2">
      <span style={{ backgroundColor: data.color }} className="w-4 h-4 rounded-full border" />
      {data.label}
    </div>
  );

  // Fetch categories, subcategories, and brands
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['all-categories'],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      const res = await axios.get('http://localhost:3000/api/v1/category/getCategories', {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data?.data || [];
    },
    enabled: !!csrfToken,
  });

  const { data: subcategories = [], isLoading: subcategoriesLoading } = useQuery({
    queryKey: ['all-subcategories'],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      const res = await axios.get('http://localhost:3000/api/v1/subcategory/getSubcategories', {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data?.data || [];
    },
    enabled: !!csrfToken,
  });

  const { data: brands = [], isLoading: brandsLoading } = useQuery({
    queryKey: ['all-brands'],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      const res = await axios.get('http://localhost:3000/api/v1/brand/getBrands', {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
      return res.data?.data || [];
    },
    enabled: !!csrfToken,
  });

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    if (type === 'checkbox') {
      setProduct((prev) => {
        const newTags = checked
          ? [...prev.tags, value]
          : prev.tags.filter((tag) => tag !== value);
        return { ...prev, tags: newTags };
      });
    } else if (type === 'file') {
      setProduct((prev) => ({ ...prev, images: Array.from(files) }));
      setErrors({ ...errors, images: '' });
    } else {
      setProduct((prev) => ({ ...prev, [name]: value }));
      setErrors({ ...errors, [name]: '' });
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!product.name.trim()) newErrors.name = 'Product name required.';
    if (!product.description.trim()) newErrors.description = 'Description required.';
    if (!product.category) newErrors.category = 'Category required.';
    if (!product.subcategory) newErrors.subcategory = 'Subcategory required.';
    if (!product.brand) newErrors.brand = 'Brand required.';
    if (!product.price) newErrors.price = 'Price required.';
    if (!product.quantity && product.quantity !== '0') newErrors.quantity = 'Quantity required.';
    if (!product.images.length) newErrors.images = 'At least one image is required.';
    if (dimensions.length > 0 && !dimensions.some((d) => d.length && d.width && d.height)) {
      newErrors.dimensions = 'At least one complete dimension (length, width, height) is required.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const createProductMutation = useMutation({
    mutationKey: ['CREATE_PRODUCT'],
    mutationFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      const formData = new FormData();
      Object.entries(product).forEach(([key, value]) => {
        if (key === 'images') {
          value.forEach((file) => formData.append('images', file));
        } else if (['materials', 'colors', 'tags'].includes(key)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value);
        }
      });

      const dimensionArray = dimensions
        .filter((d) => d.length && d.width && d.height)
        .map((d) => `${d.length}x${d.width}x${d.height}`);
      formData.set('dimensions', JSON.stringify(dimensionArray));

      return axios.post('http://localhost:3000/api/v1/product/createProduct', formData, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          'Content-Type': 'multipart/form-data',
          'X-CSRF-Token': csrfToken,
        },
        withCredentials: true,
      });
    },
    onSuccess: () => {
      toast.success('Product added successfully.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-product-toast',
      });
      setProduct({
        name: '',
        description: '',
        category: '',
        subcategory: '',
        materials: [],
        colors: [],
        dimensions: [],
        price: '',
        quantity: '',
        brand: '',
        warranty: '',
        tags: [],
        images: [],
      });
      setDimensions([]);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || 'Failed to add product';
      toast.error(msg, {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'add-product-toast',
      });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    console.log('Submitting product:', product);
    console.log('Submitting dimensions:', dimensions.filter((d) => d.length && d.width && d.height));
    createProductMutation.mutate();
  };

  if (categoriesLoading || subcategoriesLoading || brandsLoading)
    return <div className="p-4 text-gray-700 font-inter text-center">Loading...</div>;

  return (
    <div className="p-8 bg-gray-100 min-h-screen text-black font-inter">
      <ToastContainer
        theme="light"
        hideProgressBar
        position="top-right"
        autoClose={3000}
        closeOnClick
        pauseOnHover
        draggable
        containerId="add-product-toast"
      />
      <h1 className="text-xl font-semibold text-black mb-6">Add New Product</h1>
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">1. Basic Product Information</h2>
          <div className="grid gap-4">
            <div>
              <input
                name="name"
                value={product.name}
                onChange={handleChange}
                placeholder="Product Name"
                className="border border-gray-200 p-3 rounded placeholder-gray-600 w-full focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              />
              {errors.name && <p className="text-red-600 text-sm mt-1 font-inter">{errors.name}</p>}
            </div>
            <div>
              <textarea
                name="description"
                value={product.description}
                onChange={handleChange}
                placeholder="Short Description"
                className="border border-gray-200 p-3 rounded h-24 placeholder-gray-600 w-full focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              />
              {errors.description && <p className="text-red-600 text-sm mt-1 font-inter">{errors.description}</p>}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">2. Category & Subcategory</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <select
                name="category"
                value={product.category}
                onChange={handleChange}
                className="border border-gray-200 p-3 rounded w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category && <p className="text-red-600 text-sm mt-1 font-inter">{errors.category}</p>}
            </div>
            <div>
              <select
                name="subcategory"
                value={product.subcategory}
                onChange={handleChange}
                className="border border-gray-200 p-3 rounded w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                <option value="">Select Subcategory</option>
                {subcategories.map((sub) => (
                  <option key={sub._id} value={sub._id}>
                    {sub.name}
                  </option>
                ))}
              </select>
              {errors.subcategory && <p className="text-red-600 text-sm mt-1 font-inter">{errors.subcategory}</p>}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">3. Product Variants & Options</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <Select
              isMulti
              name="materials"
              options={materialOptions}
              value={product.materials.map((m) => ({ value: m, label: m }))}
              onChange={(selected) =>
                setProduct((prev) => ({
                  ...prev,
                  materials: selected.map((opt) => opt.value),
                }))
              }
              isCreatable
              placeholder="Select or type materials"
              classNamePrefix="select"
              styles={{
                control: (provided) => ({
                  ...provided,
                  borderColor: '#E5E7EB',
                  minHeight: '48px',
                  padding: '4px',
                  fontSize: '16px',
                  '&:hover': { borderColor: '#E5E7EB' },
                  boxShadow: 'none',
                  '&:focus-within': {
                    borderColor: '#1C69D3',
                    boxShadow: '0 0 0 2px rgba(28, 105, 211, 0.5)',
                  },
                }),
                valueContainer: (provided) => ({
                  ...provided,
                  padding: '0 8px',
                }),
                placeholder: (provided) => ({
                  ...provided,
                  color: '#4B5563',
                }),
              }}
            />
            <Select
              isMulti
              name="colors"
              options={colorsList}
              value={colorsList.filter((opt) => product.colors.includes(opt.value))}
              onChange={(selected) =>
                setProduct((prev) => ({
                  ...prev,
                  colors: selected.map((opt) => opt.value),
                }))
              }
              components={{ Option: customColorOption }}
              className="basic-multi-select text-black"
              classNamePrefix="select"
              styles={{
                control: (provided) => ({
                  ...provided,
                  borderColor: '#E5E7EB',
                  minHeight: '48px',
                  padding: '4px',
                  fontSize: '16px',
                  '&:hover': { borderColor: '#E5E7EB' },
                  boxShadow: 'none',
                  '&:focus-within': {
                    borderColor: '#1C69D3',
                    boxShadow: '0 0 0 2px rgba(28, 105, 211, 0.5)',
                  },
                }),
                valueContainer: (provided) => ({
                  ...provided,
                  padding: '0 8px',
                }),
                placeholder: (provided) => ({
                  ...provided,
                  color: '#4B5563',
                }),
              }}
            />
            <div>
              {dimensions.map((dim, index) => (
                <div key={index} className="grid grid-cols-3 gap-2 mb-2">
                  <input
                    type="text"
                    value={dim.length}
                    onChange={(e) =>
                      setDimensions((prev) => {
                        const updated = [...prev];
                        updated[index].length = e.target.value;
                        return updated;
                      })
                    }
                    placeholder="Length (cm)"
                    className="border border-gray-200 p-3 rounded placeholder-gray-600 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
                  />
                  <input
                    type="text"
                    value={dim.width}
                    onChange={(e) =>
                      setDimensions((prev) => {
                        const updated = [...prev];
                        updated[index].width = e.target.value;
                        return updated;
                      })
                    }
                    placeholder="Width (cm)"
                    className="border border-gray-200 p-3 rounded placeholder-gray-600 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
                  />
                  <input
                    type="text"
                    value={dim.height}
                    onChange={(e) =>
                      setDimensions((prev) => {
                        const updated = [...prev];
                        updated[index].height = e.target.value;
                        return updated;
                      })
                    }
                    placeholder="Height (cm)"
                    className="border border-gray-200 p-3 rounded placeholder-gray-600 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
                  />
                </div>
              ))}
              {errors.dimensions && <p className="text-red-600 text-sm mt-1 font-inter">{errors.dimensions}</p>}
              <button
                type="button"
                onClick={() => {
                  const last = dimensions[dimensions.length - 1];
                  if (last && (!last.length || !last.width || !last.height)) {
                    toast.warn('Please fill the current dimension before adding a new one', {
                      autoClose: 3000,
                      hideProgressBar: true,
                      theme: 'light',
                      containerId: 'add-product-toast',
                    });
                    return;
                  }
                  setDimensions((prev) => [...prev, { length: '', width: '', height: '' }]);
                }}
                className="text-[#1C69D3] hover:text-[#1557B0] text-sm mt-2"
              >
                + Add Dimension
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">4. Inventory & Pricing</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <input
                type="number"
                name="price"
                value={product.price}
                onChange={handleChange}
                placeholder="Price"
                className="border border-gray-200 p-3 rounded placeholder-gray-600 w-full focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
                min="0"
              />
              {errors.price && <p className="text-red-600 text-sm mt-1 font-inter">{errors.price}</p>}
            </div>
            <div>
              <input
                type="number"
                name="quantity"
                value={product.quantity}
                onChange={handleChange}
                placeholder="Quantity"
                className="border border-gray-200 p-3 rounded placeholder-gray-600 w-full focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
                min="0"
              />
              {errors.quantity && <p className="text-red-600 text-sm mt-1 font-inter">{errors.quantity}</p>}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">5. Brand & Warranty</h2>
          <div className="grid gap-4">
            <div className="w-full md:w-1/2">
              <select
                name="brand"
                value={product.brand}
                onChange={handleChange}
                className="border border-gray-200 p-3 rounded w-full text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                <option value="">Select Brand</option>
                {brands.map((brand) => (
                  <option key={brand._id} value={brand._id}>
                    {brand.name}
                  </option>
                ))}
              </select>
              {errors.brand && <p className="text-red-600 text-sm mt-1 font-inter">{errors.brand}</p>}
            </div>
            <textarea
              name="warranty"
              value={product.warranty}
              onChange={handleChange}
              placeholder="Warranty Info"
              className="border border-gray-200 p-3 rounded h-20 placeholder-gray-600 w-full focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
            />
            {errors.warranty && <p className="text-red-600 text-sm mt-1 font-inter">{errors.warranty}</p>}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">6. Product Media</h2>
          <div className="flex flex-wrap gap-4">
            {product.images.map((file, index) => (
              <div key={index} className="relative w-32 h-32 border border-gray-200 rounded overflow-hidden">
                <img
                  src={URL.createObjectURL(file)}
                  alt="preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    const updatedImages = product.images.filter((_, i) => i !== index);
                    setProduct((prev) => ({ ...prev, images: updatedImages }));
                  }}
                  className="absolute top-1 right-1 bg-black bg-opacity-50 text-white rounded-full w-6 h-6 flex items-center justify-center"
                >
                  ×
                </button>
              </div>
            ))}
            <div className="w-32 h-32 border-2 border-dashed border-gray-200 rounded flex items-center justify-center cursor-pointer relative">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files);
                  setProduct((prev) => ({
                    ...prev,
                    images: [...prev.images, ...files],
                  }));
                  setErrors({ ...errors, images: '' });
                }}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <span className="text-3xl text-gray-600">+</span>
            </div>
            {errors.images && <p className="text-red-600 text-sm mt-1 font-inter">{errors.images}</p>}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">7. Tags</h2>
          <div>
            {['Featured', 'Trending', 'Best Seller'].map((tag) => (
              <div className="mb-2" key={tag}>
                <label className="flex items-center text-gray-700">
                  <input
                    type="checkbox"
                    value={tag}
                    checked={product.tags.includes(tag)}
                    onChange={handleChange}
                    className="mr-2 text-[#1C69D3] focus:ring-[#1C69D3]"
                  />
                  {tag}
                </label>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          onClick={handleSubmit}
          className="mt-4 bg-[#1C69D3] text-white text-[16px] px-6 py-3 rounded flex items-center gap-2 hover:bg-[#1557B0] transition disabled:bg-gray-400"
          disabled={createProductMutation.isLoading}
        >
          {createProductMutation.isLoading ? 'Adding...' : 'Add Product'}
        </button>
      </div>
    </div>
  );
}
