import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, X, Save, Search, Edit, Trash2, DollarSign, Tag } from 'lucide-react';

interface ProductPrice {
  id: string;
  product_id: string;
  product_code: string;
  product_name: string;
  mrp: number;
  unit_price: number;
  price: number;
  price_list: string;
  discount_percentage: number;
  effective_from: string | null;
  effective_to: string | null;
  is_active: boolean;
  created_at: string;
}

interface Product {
  id: string;
  product_code: string;
  product_name: string;
  unit: string;
}

export default function PriceEntry() {
  const {} = useAuth();
  const [prices, setPrices] = useState<ProductPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPrice, setEditingPrice] = useState<ProductPrice | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [priceListFilter, setPriceListFilter] = useState('all');

  const [formData, setFormData] = useState({
    product_id: '',
    mrp: '',
    unit_price: '',
    price: '',
    price_list: 'DP',
    discount_percentage: '0',
    effective_from: '',
    effective_to: '',
    is_active: true,
  });

  const [saving, setSaving] = useState(false);

  const priceListOptions = [
    { value: 'DP', label: 'DP (Distributor Price)' },
    { value: 'SC', label: 'SC (Scheme)' },
    { value: 'RRP', label: 'RRP (Recommended Retail Price)' },
  ];

  useEffect(() => {
    fetchPrices();
  }, []);

  useEffect(() => {
    if (productSearch.length >= 2) {
      searchProducts(productSearch);
    } else {
      setProducts([]);
    }
  }, [productSearch]);

  const fetchPrices = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('product_price_tbl')
        .select(`
          *,
          product_master_tbl!product_price_tbl_product_id_fkey (
            product_code,
            product_name
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formatted: ProductPrice[] = data?.map((p: any) => ({
        id: p.id,
        product_id: p.product_id,
        product_code: p.product_master_tbl?.product_code || '',
        product_name: p.product_master_tbl?.product_name || '',
        mrp: parseFloat(p.mrp || 0),
        unit_price: parseFloat(p.unit_price || 0),
        price: parseFloat(p.price),
        price_list: p.price_list || 'DP',
        discount_percentage: parseFloat(p.discount_percentage || 0),
        effective_from: p.effective_from,
        effective_to: p.effective_to,
        is_active: p.is_active,
        created_at: p.created_at,
      })) || [];

      setPrices(formatted);
    } catch (error) {
      console.error('Error fetching prices:', error);
      alert('Error loading prices');
    } finally {
      setLoading(false);
    }
  };

  const searchProducts = async (search: string) => {
    const { data } = await supabase
      .from('product_master_tbl')
      .select('id, product_code, product_name, unit')
      .eq('is_active', true)
      .or(`product_code.ilike.%${search}%,product_name.ilike.%${search}%`)
      .limit(10);

    if (data) setProducts(data);
  };

  const filteredPrices = prices.filter(p => {
    const matchesSearch = p.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.product_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPriceList = priceListFilter === 'all' || p.price_list === priceListFilter;
    return matchesSearch && matchesPriceList;
  });

  const openModal = (price?: ProductPrice) => {
    if (price) {
      setEditingPrice(price);
      setSelectedProduct({
        id: price.product_id,
        product_code: price.product_code,
        product_name: price.product_name,
        unit: '',
      });
      setProductSearch(`${price.product_code} - ${price.product_name}`);
      setFormData({
        product_id: price.product_id,
        mrp: price.mrp.toString(),
        unit_price: price.unit_price.toString(),
        price: price.price.toString(),
        price_list: price.price_list,
        discount_percentage: price.discount_percentage.toString(),
        effective_from: price.effective_from || '',
        effective_to: price.effective_to || '',
        is_active: price.is_active,
      });
    } else {
      setEditingPrice(null);
      setSelectedProduct(null);
      setProductSearch('');
      setFormData({
        product_id: '',
        mrp: '',
        unit_price: '',
        price: '',
        price_list: 'DP',
        discount_percentage: '0',
        effective_from: '',
        effective_to: '',
        is_active: true,
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingPrice(null);
    setSelectedProduct(null);
    setProductSearch('');
  };

  const selectProduct = (product: Product) => {
    setSelectedProduct(product);
    setProductSearch(`${product.product_code} - ${product.product_name}`);
    setProducts([]);
    setFormData(prev => ({ ...prev, product_id: product.id }));
  };

  const handleSave = async () => {
    if (!selectedProduct) {
      alert('Please select a product');
      return;
    }

    if (!formData.mrp || parseFloat(formData.mrp) <= 0) {
      alert('Please enter a valid MRP');
      return;
    }

    if (!formData.unit_price || parseFloat(formData.unit_price) <= 0) {
      alert('Please enter a valid Unit Price');
      return;
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      alert('Please enter a valid Price');
      return;
    }

    setSaving(true);
    try {
      const priceData = {
        product_id: formData.product_id,
        mrp: parseFloat(formData.mrp),
        unit_price: parseFloat(formData.unit_price),
        price: parseFloat(formData.price),
        price_list: formData.price_list,
        discount_percentage: parseFloat(formData.discount_percentage || '0'),
        effective_from: formData.effective_from || null,
        effective_to: formData.effective_to || null,
        is_active: formData.is_active,
      };

      if (editingPrice) {
        const { error } = await supabase
          .from('product_price_tbl')
          .update(priceData)
          .eq('id', editingPrice.id);

        if (error) throw error;
        alert('Price updated successfully!');
      } else {
        const { data: existingPrice } = await supabase
          .from('product_price_tbl')
          .select('id')
          .eq('product_id', formData.product_id)
          .eq('price_list', formData.price_list)
          .maybeSingle();

        if (existingPrice) {
          alert(`A price already exists for this product with price list ${formData.price_list}. Please edit the existing price.`);
          setSaving(false);
          return;
        }

        const { error } = await supabase
          .from('product_price_tbl')
          .insert([priceData]);

        if (error) throw error;
        alert('Price created successfully!');
      }

      closeModal();
      fetchPrices();
    } catch (error) {
      console.error('Error saving price:', error);
      alert('Error saving price. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (priceId: string) => {
    if (!confirm('Are you sure you want to delete this price?')) return;

    try {
      const { error } = await supabase
        .from('product_price_tbl')
        .delete()
        .eq('id', priceId);

      if (error) throw error;
      alert('Price deleted successfully!');
      fetchPrices();
    } catch (error) {
      console.error('Error deleting price:', error);
      alert('Error deleting price');
    }
  };

  const getPriceListBadgeColor = (priceList: string) => {
    switch (priceList) {
      case 'DP': return 'bg-blue-100 text-blue-700';
      case 'SC': return 'bg-green-100 text-green-700';
      case 'RRP': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amazon-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Price Management</h1>
          <p className="text-slate-600 mt-1">Manage product pricing with MRP, Unit Price, and Price Lists</p>
        </div>
        <button
          onClick={() => openModal()}
          className="flex items-center gap-2 px-4 py-2 bg-amazon-500 text-white rounded-lg hover:bg-amazon-600 transition"
        >
          <Plus className="w-5 h-5" />
          Add Price
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-4 border-b border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by product name or code..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
              />
            </div>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <select
                value={priceListFilter}
                onChange={(e) => setPriceListFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
              >
                <option value="all">All Price Lists</option>
                <option value="DP">DP (Distributor Price)</option>
                <option value="SC">SC (Scheme)</option>
                <option value="RRP">RRP (Recommended Retail Price)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Product Code</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Product Name</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Price List</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">MRP</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Unit Price</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Selling Price</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Discount %</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Effective From</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Effective To</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPrices.map((price) => (
                <tr key={price.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 text-sm font-mono text-slate-700">{price.product_code}</td>
                  <td className="py-3 px-4 text-sm text-slate-900">{price.product_name}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getPriceListBadgeColor(price.price_list)}`}>
                      {price.price_list}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-right font-medium text-slate-900">
                    ₹{price.mrp.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-sm text-right text-slate-700">
                    ₹{price.unit_price.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-sm text-right font-semibold text-green-700">
                    ₹{price.price.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-sm text-right text-slate-600">
                    {price.discount_percentage}%
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600">
                    {price.effective_from || '-'}
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600">
                    {price.effective_to || '-'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                      price.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {price.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openModal(price)}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded transition"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(price.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded transition"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredPrices.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <DollarSign className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p className="text-lg font-medium">No prices found</p>
              <p className="text-sm mt-1">Add a new price to get started</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-amazon-500 to-amazon-600 px-6 py-4 rounded-t-xl flex items-center justify-between">
              <h3 className="text-xl font-semibold text-white">
                {editingPrice ? 'Edit Price' : 'Add New Price'}
              </h3>
              <button onClick={closeModal} className="text-white hover:text-amazon-100">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="relative">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Product * {editingPrice && '(Read Only)'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Type to search product..."
                    disabled={!!editingPrice}
                    className={`w-full px-3 py-2 pr-10 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent outline-none ${
                      editingPrice ? 'bg-slate-100 cursor-not-allowed' : ''
                    }`}
                  />
                  <Search className="absolute right-3 top-2.5 w-5 h-5 text-slate-400" />
                </div>
                {products.length > 0 && !editingPrice && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {products.map(product => (
                      <button
                        key={product.id}
                        onClick={() => selectProduct(product)}
                        className="w-full px-3 py-2 text-left hover:bg-blue-50 transition"
                      >
                        <div className="font-medium text-slate-800">
                          {product.product_code} - {product.product_name}
                        </div>
                        <div className="text-sm text-slate-600">Unit: {product.unit}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Price List * {editingPrice && '(Read Only)'}
                  </label>
                  <select
                    value={formData.price_list}
                    onChange={(e) => setFormData({ ...formData, price_list: e.target.value })}
                    disabled={!!editingPrice}
                    className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent ${
                      editingPrice ? 'bg-slate-100 cursor-not-allowed' : ''
                    }`}
                  >
                    {priceListOptions.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    MRP * (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.mrp}
                    onChange={(e) => setFormData({ ...formData, mrp: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Unit Price * (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.unit_price}
                    onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Selling Price * (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Discount %
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={formData.discount_percentage}
                    onChange={(e) => setFormData({ ...formData, discount_percentage: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Effective From
                  </label>
                  <input
                    type="date"
                    value={formData.effective_from}
                    onChange={(e) => setFormData({ ...formData, effective_from: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Effective To
                  </label>
                  <input
                    type="date"
                    value={formData.effective_to}
                    onChange={(e) => setFormData({ ...formData, effective_to: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formData.is_active ? 'active' : 'inactive'}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                <h4 className="font-semibold text-blue-900 mb-2">Price List Types:</h4>
                <ul className="space-y-1 text-sm text-blue-800">
                  <li>• <span className="font-medium">DP (Distributor Price)</span> - Price for distributors</li>
                  <li>• <span className="font-medium">SC (Scheme)</span> - Special scheme pricing</li>
                  <li>• <span className="font-medium">RRP (Recommended Retail Price)</span> - Suggested retail price</li>
                </ul>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSave}
                  disabled={saving || !selectedProduct}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-amazon-500 text-white rounded-lg hover:bg-amazon-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-5 h-5" />
                  {saving ? 'Saving...' : 'Save Price'}
                </button>
                <button
                  onClick={closeModal}
                  className="px-6 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
