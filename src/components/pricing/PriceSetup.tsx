import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import {
  Plus, Search, X, Save, Upload, Download,
  Edit2, Trash2, Check, Tag, Package
} from 'lucide-react';

interface Product {
  id: string;
  product_code: string;
  product_name: string;
  brand_id?: string;
  brand_name?: string;
}

interface PriceRecord {
  id: string;
  product_id: string;
  product_code: string;
  product_name: string;
  brand_name: string;
  price_list: string;
  mrp: number;
  unit_price: number;
  price: number;
  discount_percentage: number;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean;
}

interface PriceListOption {
  id: string;
  pricelist_code: string;
  pricelist_name: string;
  is_active: boolean;
}

export default function PriceSetup() {
  useAuth();
  const [prices, setPrices] = useState<PriceRecord[]>([]);
  const [filteredPrices, setFilteredPrices] = useState<PriceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [priceListFilter, setPriceListFilter] = useState('all');
  const [priceLists, setPriceLists] = useState<PriceListOption[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [selectedBrandFilter, setSelectedBrandFilter] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<{id: string; brand_name: string}[]>([]);

  const [formData, setFormData] = useState({
    product_id: '',
    product_name: '',
    price_list: 'DP',
    mrp: 0,
    unit_price: 0,
    price: 0,
    discount_percentage: 0,
    effective_from: new Date().toISOString().split('T')[0],
    effective_to: '',
    is_active: true
  });

  const calculateSellingPrice = (unitPrice: number, discountPercentage: number) => {
    return unitPrice - (unitPrice * discountPercentage / 100);
  };

  const updateFormField = (field: string, value: any) => {
    const updated = { ...formData, [field]: value };

    if (field === 'unit_price' || field === 'discount_percentage') {
      updated.price = calculateSellingPrice(
        field === 'unit_price' ? value : formData.unit_price,
        field === 'discount_percentage' ? value : formData.discount_percentage
      );
    }

    setFormData(updated);
  };

  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchPriceLists = async () => {
    try {
      const { data, error } = await supabase
        .from('pricelist_master_tbl')
        .select('id, pricelist_code, pricelist_name, is_active')
        .eq('is_active', true)
        .order('pricelist_name')
        .limit(100);

      if (error) throw error;
      setPriceLists(data || []);

      if (data && data.length > 0) {
        setFormData(prev => ({ ...prev, price_list: data[0].pricelist_code }));
      }
    } catch (error) {
      console.error('Error fetching price lists:', error);
    }
  };

  useEffect(() => {
    fetchPriceLists();
    fetchPrices();
    loadProducts();
  }, []);

  useEffect(() => {
    filterPrices();
  }, [prices, searchTerm, priceListFilter]);

  useEffect(() => {
    if (productSearch.length >= 2) {
      let filtered = products;

      if (selectedBrandFilter) {
        filtered = filtered.filter(p => p.brand_id === selectedBrandFilter);
      }

      if (productSearch) {
        const searchLower = productSearch.toLowerCase();
        filtered = filtered.filter(p =>
          p.product_code.toLowerCase().includes(searchLower) ||
          p.product_name.toLowerCase().includes(searchLower)
        );
      }

      setFilteredProducts(filtered.slice(0, 20));
    } else {
      setFilteredProducts([]);
    }
  }, [productSearch, products, selectedBrandFilter]);

  const loadProducts = async () => {
    const [productsData, brandsData] = await Promise.all([
      supabase
        .from('product_master_tbl')
        .select(`
          id,
          product_code,
          product_name,
          brand_id,
          brand_master_tbl (brand_name)
        `)
        .eq('is_active', true)
        .order('product_name')
        .limit(100000),
      supabase
        .from('brand_master_tbl')
        .select('id, brand_name')
        .eq('is_active', true)
        .order('brand_name')
        .limit(10000)
    ]);

    if (productsData.data) {
      const productsWithBrand = productsData.data.map(p => ({
        id: p.id,
        product_code: p.product_code,
        product_name: p.product_name,
        brand_id: p.brand_id,
        brand_name: (p.brand_master_tbl as any)?.brand_name || ''
      }));
      setProducts(productsWithBrand);
    }

    if (brandsData.data) {
      setBrands(brandsData.data);
    }
  };

  const fetchPrices = async () => {
    try {
      const { data, error } = await supabase
        .from('product_price_tbl')
        .select(`
          id,
          product_id,
          price_list,
          mrp,
          unit_price,
          price,
          discount_percentage,
          effective_from,
          effective_to,
          is_active,
          product_master_tbl (
            product_code,
            product_name,
            brand_master_tbl (brand_name)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData = data?.map((item: any) => ({
        id: item.id,
        product_id: item.product_id,
        product_code: item.product_master_tbl?.product_code || '',
        product_name: item.product_master_tbl?.product_name || '',
        brand_name: item.product_master_tbl?.brand_master_tbl?.brand_name || '',
        price_list: item.price_list,
        mrp: item.mrp,
        unit_price: item.unit_price,
        price: item.price,
        discount_percentage: item.discount_percentage,
        effective_from: item.effective_from,
        effective_to: item.effective_to,
        is_active: item.is_active
      })) || [];

      setPrices(formattedData);
    } catch (error) {
      console.error('Error fetching prices:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterPrices = () => {
    let filtered = prices;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(p =>
        p.product_code.toLowerCase().includes(search) ||
        p.product_name.toLowerCase().includes(search) ||
        p.brand_name.toLowerCase().includes(search)
      );
    }

    if (priceListFilter !== 'all') {
      filtered = filtered.filter(p => p.price_list === priceListFilter);
    }

    setFilteredPrices(filtered);
  };

  const openModal = (price?: PriceRecord) => {
    if (price) {
      setEditingId(price.id);
      setFormData({
        product_id: price.product_id,
        product_name: price.product_name,
        price_list: price.price_list,
        mrp: price.mrp,
        unit_price: price.unit_price,
        price: price.price,
        discount_percentage: price.discount_percentage,
        effective_from: price.effective_from,
        effective_to: price.effective_to || '',
        is_active: price.is_active
      });
      setProductSearch(`${price.product_code} - ${price.product_name}`);
    } else {
      setEditingId(null);
      setFormData({
        product_id: '',
        product_name: '',
        price_list: 'DP',
        mrp: 0,
        unit_price: 0,
        price: 0,
        discount_percentage: 0,
        effective_from: new Date().toISOString().split('T')[0],
        effective_to: '',
        is_active: true
      });
      setProductSearch('');
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setProductSearch('');
    setFilteredProducts([]);
  };

  const selectProduct = (product: Product) => {
    setFormData({ ...formData, product_id: product.id, product_name: product.product_name });
    setProductSearch(`${product.product_code} - ${product.product_name}`);
    setFilteredProducts([]);
  };

  const handleSave = async () => {
    if (!formData.product_id) {
      alert('Please select a product');
      return;
    }

    setSaving(true);

    try {
      const priceData = {
        product_id: formData.product_id,
        price_list: formData.price_list,
        mrp: formData.mrp,
        unit_price: formData.unit_price,
        price: formData.price,
        discount_percentage: formData.discount_percentage,
        effective_from: formData.effective_from,
        effective_to: formData.effective_to || null,
        is_active: formData.is_active
      };

      if (editingId) {
        const { error } = await supabase
          .from('product_price_tbl')
          .update(priceData)
          .eq('id', editingId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('product_price_tbl')
          .insert([priceData]);

        if (error) throw error;
      }

      await fetchPrices();
      closeModal();
    } catch (error) {
      console.error('Error saving price:', error);
      alert('Error saving price. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this price?')) return;

    try {
      const { error } = await supabase
        .from('product_price_tbl')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchPrices();
    } catch (error) {
      console.error('Error deleting price:', error);
      alert('Error deleting price. Please try again.');
    }
  };

  const downloadTemplate = () => {
    const headers = ['product_code', 'price_list', 'mrp', 'unit_price', 'price', 'discount_percentage'];
    const csvContent = headers.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'price_setup_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      alert('Please select a CSV file');
      return;
    }

    setUploading(true);
    const referenceNo = `PSU-${Date.now()}`;

    try {
      const text = await bulkFile.text();
      const lines = text.split('\n');

      const { data: allProducts } = await supabase
        .from('product_master_tbl')
        .select('id, product_code');

      const productMap = new Map(
        allProducts?.map(p => [p.product_code.toLowerCase(), p.id]) || []
      );

      const priceRecords = [];
      const errorRecords = [];
      let successCount = 0;
      let errorCount = 0;

      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;

        const values = lines[i].split(',').map(v => v.trim());
        const [productCode, priceList, mrp, unitPrice, price, discountPercentage] = values;

        if (!productCode || !priceList || !mrp || !unitPrice || !price) {
          errorCount++;
          errorRecords.push({
            reference_no: referenceNo,
            screen_name: 'Price Setup',
            row_number: i + 1,
            error_message: 'Missing required fields',
            row_data: { product_code: productCode, price_list: priceList },
          });
          continue;
        }

        const productId = productMap.get(productCode.toLowerCase());
        if (!productId) {
          errorCount++;
          errorRecords.push({
            reference_no: referenceNo,
            screen_name: 'Price Setup',
            row_number: i + 1,
            error_message: `Product not found: ${productCode}`,
            row_data: { product_code: productCode },
          });
          continue;
        }

        const validPriceList = priceLists.find(pl =>
          pl.pricelist_code.toUpperCase() === priceList.toUpperCase()
        );
        if (!validPriceList) {
          errorCount++;
          const validCodes = priceLists.map(pl => pl.pricelist_code).join(', ');
          errorRecords.push({
            reference_no: referenceNo,
            screen_name: 'Price Setup',
            row_number: i + 1,
            error_message: `Invalid price_list: ${priceList}. Must be one of: ${validCodes}`,
            row_data: { product_code: productCode, price_list: priceList },
          });
          continue;
        }

        const calculatedPrice = parseFloat(unitPrice) - (parseFloat(unitPrice) * (parseFloat(discountPercentage) || 0) / 100);

        priceRecords.push({
          product_id: productId,
          price_list: priceList.toUpperCase(),
          mrp: parseFloat(mrp),
          unit_price: parseFloat(unitPrice),
          price: calculatedPrice,
          discount_percentage: parseFloat(discountPercentage) || 0,
          effective_from: new Date().toISOString().split('T')[0],
          is_active: true
        });
        successCount++;
      }

      if (errorRecords.length > 0) {
        await supabase.from('upload_error_tbl').insert(errorRecords);
      }

      if (priceRecords.length > 0) {
        const { error } = await supabase
          .from('product_price_tbl')
          .insert(priceRecords);

        if (error) throw error;
      }

      if (errorCount > 0) {
        alert(`Upload completed!\n\nSuccessful: ${successCount}\nErrors: ${errorCount}\n\nReference: ${referenceNo}\n\nCheck the error log for details.`);
      } else {
        alert(`Successfully uploaded ${successCount} price records!`);
      }

      setShowBulkUpload(false);
      setBulkFile(null);
      await fetchPrices();
    } catch (error) {
      console.error('Error uploading prices:', error);
      alert('Error uploading prices. Please check your file format.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Price Setup</h1>
        <p className="text-slate-600">Manage product prices for different price lists</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-4 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by product code, name, or brand..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={priceListFilter}
              onChange={(e) => setPriceListFilter(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Price Lists</option>
              {priceLists.map(pl => (
                <option key={pl.id} value={pl.pricelist_code}>
                  {pl.pricelist_code} - {pl.pricelist_name}
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowBulkUpload(!showBulkUpload)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
            >
              <Upload className="w-4 h-4" />
              <span className="hidden sm:inline">Bulk Upload</span>
            </button>
            <button
              onClick={() => openModal()}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Price</span>
            </button>
          </div>
        </div>

        {showBulkUpload && (
          <div className="p-6 bg-blue-50 border-b border-slate-200">
            <div className="max-w-2xl">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Bulk Upload Prices</h3>
              <div className="space-y-4">
                <div className="bg-white rounded-lg p-4 border border-blue-200">
                  <h4 className="text-sm font-semibold text-slate-700 mb-2">CSV Format:</h4>
                  <p className="text-xs text-slate-600 font-mono mb-2">
                    product_code, price_list, mrp, unit_price, price, discount_percentage
                  </p>
                  <ul className="text-xs text-slate-600 space-y-1">
                    <li>• price_list must be a valid code from Price List Master</li>
                    <li>• All price values should be numeric</li>
                    <li>• discount_percentage is optional (defaults to 0)</li>
                    <li>• Selling price = unit_price - (unit_price × discount_%)</li>
                  </ul>
                </div>

                <button
                  onClick={downloadTemplate}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition"
                >
                  <Download className="w-4 h-4" />
                  Download Template
                </button>

                <div>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setBulkFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleBulkUpload}
                    disabled={!bulkFile || uploading}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    {uploading ? 'Uploading...' : 'Upload'}
                  </button>
                  <button
                    onClick={() => {
                      setShowBulkUpload(false);
                      setBulkFile(null);
                    }}
                    className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Product Code</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Product Name</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Brand</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Price List</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">MRP</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Unit Price</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Price</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Discount %</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPrices.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-12 text-slate-500">
                    <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-lg font-medium">No prices found</p>
                    <p className="text-sm mt-1">Add prices to get started</p>
                  </td>
                </tr>
              ) : (
                filteredPrices.map((price) => (
                  <tr key={price.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4 text-sm text-slate-700">{price.product_code}</td>
                    <td className="py-3 px-4 text-sm text-slate-700">{price.product_name}</td>
                    <td className="py-3 px-4 text-sm text-slate-600">{price.brand_name}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-700">
                        {price.price_list}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-right text-slate-700">₹{price.mrp.toFixed(2)}</td>
                    <td className="py-3 px-4 text-sm text-right text-slate-700">₹{price.unit_price.toFixed(2)}</td>
                    <td className="py-3 px-4 text-sm text-right font-semibold text-slate-800">₹{price.price.toFixed(2)}</td>
                    <td className="py-3 px-4 text-sm text-right text-slate-600">{price.discount_percentage.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-center">
                      {price.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                          <Check className="w-3 h-3" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openModal(price)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded transition"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 border-b border-blue-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                    <Tag className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-xl font-bold text-white">
                    {editingId ? 'Edit Price' : 'Add New Price'}
                  </h2>
                </div>
                <button
                  onClick={closeModal}
                  className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="relative">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Product *
                </label>
                <div className="flex gap-3 mb-2">
                  <select
                    value={selectedBrandFilter}
                    onChange={(e) => setSelectedBrandFilter(e.target.value)}
                    disabled={!!editingId}
                    className="w-64 px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-slate-50"
                  >
                    <option value="">All Brands</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>
                        {brand.brand_name}
                      </option>
                    ))}
                  </select>
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search by product code or name..."
                      disabled={!!editingId}
                      className="w-full px-4 py-3 pl-11 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-slate-50"
                    />
                    <Search className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                  </div>
                </div>
                {filteredProducts.length > 0 && (
                  <div className="absolute z-10 w-full mt-2 bg-white border border-slate-300 rounded-lg shadow-xl max-h-64 overflow-y-auto">
                    {filteredProducts.map(product => (
                      <button
                        key={product.id}
                        onClick={() => selectProduct(product)}
                        className="w-full px-4 py-3 text-left hover:bg-blue-50 transition border-b border-slate-100 last:border-0"
                      >
                        <div className="font-semibold text-slate-800">
                          {product.product_code} - {product.product_name}
                        </div>
                        <div className="text-sm text-slate-600 mt-1">
                          Brand: {product.brand_name}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Price List *
                </label>
                <select
                  value={formData.price_list}
                  onChange={(e) => updateFormField('price_list', e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  {priceLists.map(pl => (
                    <option key={pl.id} value={pl.pricelist_code}>
                      {pl.pricelist_code} - {pl.pricelist_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    MRP *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.mrp}
                    onChange={(e) => updateFormField('mrp', parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Unit Price *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.unit_price}
                    onChange={(e) => updateFormField('unit_price', parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Discount %
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={formData.discount_percentage}
                    onChange={(e) => updateFormField('discount_percentage', parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Selling Price (Auto-calculated)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    disabled
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg bg-slate-50 text-slate-700 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Effective From *
                  </label>
                  <input
                    type="date"
                    value={formData.effective_from}
                    onChange={(e) => setFormData({ ...formData, effective_from: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Effective To
                  </label>
                  <input
                    type="date"
                    value={formData.effective_to}
                    onChange={(e) => setFormData({ ...formData, effective_to: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-slate-700">
                  Active
                </label>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button
                onClick={closeModal}
                className="px-6 py-2.5 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !formData.product_id}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 font-medium"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Price'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
