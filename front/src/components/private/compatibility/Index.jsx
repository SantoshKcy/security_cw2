import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { FaEdit, FaTrash, FaWrench } from 'react-icons/fa';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const api = axios.create({
  baseURL: 'http://localhost:3000/api/v1',
  headers: {
    Authorization: `Bearer ${sessionStorage.getItem('token')}`,
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

export default function ManageCompatibility() {
  const [activeTab, setActiveTab] = useState('makes');
  const [makeInput, setMakeInput] = useState('');
  const [modelInput, setModelInput] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedMake, setSelectedMake] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedYears, setSelectedYears] = useState([]);
  const [selectedMakeForModel, setSelectedMakeForModel] = useState('');
  const [selectedMakeForYear, setSelectedMakeForYear] = useState('');
  const [selectedModelForYear, setSelectedModelForYear] = useState('');
  const [yearInput, setYearInput] = useState('');
  const [editingMake, setEditingMake] = useState(null);
  const [editMakeInput, setEditMakeInput] = useState('');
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
        api.defaults.headers['X-CSRF-Token'] = res.data.csrfToken;
      } catch (err) {
        console.error('Failed to fetch CSRF token:', err);
        toast.error('Failed to initialize compatibility management. Please try again.', {
          autoClose: 3000,
          hideProgressBar: true,
          theme: 'light',
          containerId: 'manage-compatibility-toast',
        });
      }
    };
    fetchCsrfToken();
  }, []);

  // Fetch Makes
  const { data: makes = [], isLoading: makesLoading } = useQuery({
    queryKey: ['makes'],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      return (await api.get('/make/getMakes')).data.data;
    },
    enabled: !!csrfToken,
  });

  // Fetch Models for selected make in year tab
  const { data: models = [], isLoading: modelsLoading } = useQuery({
    queryKey: ['models', selectedMakeForYear],
    queryFn: async () => {
      if (!selectedMakeForYear) return [];
      return (await api.get(`/model/by-make/${selectedMakeForYear}`)).data.data;
    },
    enabled: !!selectedMakeForYear && !!csrfToken,
  });

  // Fetch products
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      return (await api.get('/product/')).data.data;
    },
    enabled: !!csrfToken,
  });

  // Fetch models for selectedMake
  const { data: compatibilityModels = [], isLoading: compatibilityModelsLoading } = useQuery({
    queryKey: ['compatibility-models', selectedMake],
    queryFn: async () => {
      if (!selectedMake) return [];
      return (await api.get(`/model/by-make/${selectedMake}`)).data.data;
    },
    enabled: !!selectedMake && !!csrfToken,
  });

  // Fetch years for selectedModel
  const { data: years = [], isLoading: yearsLoading } = useQuery({
    queryKey: ['years', selectedModel],
    queryFn: async () => {
      if (!selectedModel) return [];
      return (await api.get(`/year/getYearsByModel/${selectedModel}`)).data.data;
    },
    enabled: !!selectedModel && !!csrfToken,
  });

  // Add Make
  const addMake = useMutation({
    mutationFn: () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      return api.post('/make/createMake', { name: makeInput });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['makes']);
      setMakeInput('');
      toast.success('Make added successfully!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to add make.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
  });

  // Edit Make
  const editMake = useMutation({
    mutationFn: () =>
      api.put(`/make/updateMake/${editingMake}`, { name: editMakeInput }),
    onSuccess: () => {
      queryClient.invalidateQueries(['makes']);
      setEditingMake(null);
      setEditMakeInput('');
      toast.success('Make updated successfully!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update make.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
  });

  // Delete Make
  const deleteMake = useMutation({
    mutationFn: (id) => {
      if (!csrfToken) throw new Error('CSRF token not available');
      return api.delete(`/make/deleteMake/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['makes']);
      toast.success('Make deleted successfully!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to delete make.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
  });

  // Add Model
  const addModel = useMutation({
    mutationFn: () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      return api.post('/model/createModel', {
        name: modelInput,
        makeId: selectedMakeForModel,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['makes']);
      queryClient.invalidateQueries(['models', selectedMakeForYear]);
      setModelInput('');
      toast.success('Model added successfully!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to add model.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
  });

  // Add Year
  const addYear = useMutation({
    mutationFn: () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      return api.post('/year/createYear', {
        modelId: selectedModelForYear,
        year: yearInput,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['models', selectedMakeForYear]);
      queryClient.invalidateQueries(['years', selectedModel]);
      setYearInput('');
      toast.success('Year added successfully!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to add year.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
  });

  // Add Compatibility
  const addCompatibility = useMutation({
    mutationFn: () => {
      if (!csrfToken) throw new Error('CSRF token not available');
      return api.post('/compatibility/createCompatibility', {
        product: selectedProduct,
        make: selectedMake,
        model: selectedModel,
        years: selectedYears,
      });
    },
    onSuccess: () => {
      setSelectedMake('');
      setSelectedModel('');
      setSelectedYears([]);
      setSelectedProduct('');
      toast.success('Compatibility added successfully!', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to add compatibility.', {
        autoClose: 3000,
        hideProgressBar: true,
        theme: 'light',
        containerId: 'manage-compatibility-toast',
      });
    },
  });

  if (makesLoading || modelsLoading || productsLoading || compatibilityModelsLoading || yearsLoading) {
    return <div className="p-4 text-gray-700 font-inter text-center">Loading...</div>;
  }

  return (
    <div className="p-4 bg-gray-100 min-h-screen font-inter">
      <div className="max-w-7xl mx-auto bg-white rounded-lg shadow-md p-6">
        <ToastContainer
          theme="light"
          hideProgressBar
          position="top-right"
          autoClose={3000}
          closeOnClick
          pauseOnHover
          draggable
          containerId="manage-compatibility-toast"
        />
        <h1 className="text-xl font-semibold text-black mb-6 flex items-center gap-2">
          <FaWrench className="text-[#1C69D3]" /> Manage Compatibility
        </h1>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('makes')}
            className={`px-4 py-2 w-[130px] rounded border border-gray-200 ${
              activeTab === 'makes' ? 'bg-[#1C69D3] text-white' : 'bg-white text-black hover:bg-gray-50'
            }`}
          >
            Makes
          </button>
          <button
            onClick={() => setActiveTab('models')}
            className={`px-4 py-2 w-[130px] rounded border border-gray-200 ${
              activeTab === 'models' ? 'bg-[#1C69D3] text-white' : 'bg-white text-black hover:bg-gray-50'
            }`}
          >
            Models
          </button>
          <button
            onClick={() => setActiveTab('years')}
            className={`px-4 py-2 w-[130px] rounded border border-gray-200 ${
              activeTab === 'years' ? 'bg-[#1C69D3] text-white' : 'bg-white text-black hover:bg-gray-50'
            }`}
          >
            Years
          </button>
          <button
            onClick={() => setActiveTab('compatibility')}
            className={`px-4 py-2 w-[130px] rounded border border-gray-200 ${
              activeTab === 'compatibility' ? 'bg-[#1C69D3] text-white' : 'bg-white text-black hover:bg-gray-50'
            }`}
          >
            Compatibility
          </button>
        </div>

        {activeTab === 'makes' && (
          <div>
            <div className="flex gap-2 mb-4">
              <input
                value={makeInput}
                onChange={(e) => setMakeInput(e.target.value)}
                type="text"
                placeholder="Enter Make (e.g. Toyota)"
                className="p-2 rounded border border-gray-200 placeholder-gray-600 w-1/2 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              />
              <button
                onClick={() => addMake.mutate()}
                className="bg-[#1C69D3] text-white px-4 py-2 rounded hover:bg-[#1557B0] transition disabled:bg-gray-400"
                disabled={addMake.isLoading}
              >
                Add Make
              </button>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200">
              <h2 className="text-lg font-semibold text-gray-700 mb-2">Existing Makes</h2>
              <ul>
                {makes.map((make) => (
                  <li key={make._id} className="flex justify-between items-center border-b border-gray-200 py-2">
                    {editingMake === make._id ? (
                      <div className="flex gap-2 w-full">
                        <input
                          value={editMakeInput}
                          onChange={(e) => setEditMakeInput(e.target.value)}
                          type="text"
                          placeholder="Edit Make"
                          className="p-2 rounded border border-gray-200 placeholder-gray-600 w-full focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
                        />
                        <button
                          onClick={() => editMake.mutate()}
                          className="bg-[#1C69D3] text-white px-4 py-2 rounded hover:bg-[#1557B0] transition"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setEditingMake(null);
                            setEditMakeInput('');
                          }}
                          className="bg-gray-300 text-black px-4 py-2 rounded hover:bg-gray-400 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <span>{make.name}</span>
                        <div className="flex gap-3">
                          <FaEdit
                            className="cursor-pointer text-[#1C69D3] hover:text-[#1557B0]"
                            onClick={() => {
                              setEditingMake(make._id);
                              setEditMakeInput(make.name);
                            }}
                          />
                          <FaTrash
                            className="cursor-pointer text-[#E53E3E] hover:text-[#C53030]"
                            onClick={() => deleteMake.mutate(make._id)}
                          />
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'models' && (
          <div>
            <div className="grid grid-cols-4 gap-4 mb-4">
              <select
                value={selectedMakeForModel}
                onChange={(e) => setSelectedMakeForModel(e.target.value)}
                className="p-2 rounded border border-gray-200 text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                <option value="">Select Make</option>
                {makes.map((make) => (
                  <option key={make._id} value={make._id}>
                    {make.name}
                  </option>
                ))}
              </select>
              <input
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                type="text"
                placeholder="Model Name (e.g. Supra)"
                className="p-2 rounded border border-gray-200 placeholder-gray-600 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              />
              <div></div>
              <button
                onClick={() => addModel.mutate()}
                className="bg-[#1C69D3] text-white px-4 py-2 rounded hover:bg-[#1557B0] transition disabled:bg-gray-400"
                disabled={addModel.isLoading || !selectedMakeForModel || !modelInput}
              >
                Add Model
              </button>
            </div>
          </div>
        )}

        {activeTab === 'years' && (
          <div>
            <div className="grid grid-cols-4 gap-4 mb-4">
              <select
                value={selectedMakeForYear}
                onChange={(e) => {
                  setSelectedMakeForYear(e.target.value);
                  setSelectedModelForYear('');
                }}
                className="p-2 rounded border border-gray-200 text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                <option value="">Select Make</option>
                {makes.map((make) => (
                  <option key={make._id} value={make._id}>
                    {make.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedModelForYear}
                onChange={(e) => setSelectedModelForYear(e.target.value)}
                className="p-2 rounded border border-gray-200 text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                <option value="">Select Model</option>
                {models.map((model) => (
                  <option key={model._id} value={model._id}>
                    {model.name}
                  </option>
                ))}
              </select>
              <input
                value={yearInput}
                onChange={(e) => setYearInput(e.target.value)}
                type="number"
                placeholder="Add Year (e.g. 2024)"
                className="p-2 rounded border border-gray-200 placeholder-gray-600 focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              />
              <button
                onClick={() => addYear.mutate()}
                className="bg-[#1C69D3] text-white px-4 py-2 rounded hover:bg-[#1557B0] transition disabled:bg-gray-400"
                disabled={addYear.isLoading || !selectedModelForYear || !yearInput}
              >
                Add Year
              </button>
            </div>
          </div>
        )}

        {activeTab === 'compatibility' && (
          <div>
            <div className="grid grid-cols-4 gap-4 mb-4">
              <select
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
                className="p-2 rounded border border-gray-200 text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                <option value="">Select Product</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedMake}
                onChange={(e) => {
                  setSelectedMake(e.target.value);
                  setSelectedModel('');
                  setSelectedYears([]);
                }}
                className="p-2 rounded border border-gray-200 text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                <option value="">Select Make</option>
                {makes.map((make) => (
                  <option key={make._id} value={make._id}>
                    {make.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedModel}
                onChange={(e) => {
                  setSelectedModel(e.target.value);
                  setSelectedYears([]);
                }}
                className="p-2 rounded border border-gray-200 text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                <option value="">Select Model</option>
                {compatibilityModels.map((model) => (
                  <option key={model._id} value={model._id}>
                    {model.name}
                  </option>
                ))}
              </select>
              <select
                multiple
                value={selectedYears}
                onChange={(e) => {
                  const options = Array.from(e.target.selectedOptions).map((o) => o.value);
                  setSelectedYears(options);
                }}
                className="p-2 rounded border border-gray-200 text-black focus:ring-2 focus:ring-[#1C69D3] focus:border-transparent"
              >
                {years.map((y) => (
                  <option key={y._id} value={y._id}>
                    {y.year}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => addCompatibility.mutate()}
              disabled={
                addCompatibility.isLoading ||
                !selectedProduct ||
                !selectedMake ||
                !selectedModel ||
                selectedYears.length === 0
              }
              className="bg-[#1C69D3] text-white px-4 py-2 rounded hover:bg-[#1557B0] transition disabled:bg-gray-400"
            >
              Add Compatibility
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
