import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getGPSLocation, updateUserLocation, updateUserActivity } from '../../utils/gps';
import {
  Plus, Search, X, Save, ShoppingCart, User, Package,
  Calendar, CreditCard, Truck, MapPin, Trash2,
  CheckCircle, DollarSign, Gift
} from 'lucide-react';

interface Branch {
  id: string;
  branch_code: string;
  branch_name: string;
}

interface Customer {
  id: string;
  customer_code: string;
  customer_name: string;
  mobile_no: string;
  customer_type: string;
}

interface Product {
  id: string;
  product_code: string;
  product_name: string;
  brand_id: string;
  brand_name?: string;
  gst_rate: number;
}

interface OrderLine {
  id: string;
  product_id: string;
  product_code: string;
  product_name: string;
  brand_name: string;
  brand_id: string;
  quantity: number;
  unit_price: number;
  discount_percentage: number;
  discount_amount: number;
  tax_percentage: number;
  tax_amount: number;
  line_total: number;
  notes: string;
  applicable_schemes?: string[];
}

export default function OrderList() {
  const { user, isCustomer } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [selectedBranch, setSelectedBranch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerRoute, setCustomerRoute] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [orderType, setOrderType] = useState('Visit Order');
  const [paymentType, setPaymentType] = useState('Cash on Delivery');
  const [modeOfTransport, setModeOfTransport] = useState('Own Vehicle');

  const [orderLines, setOrderLines] = useState<OrderLine[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [selectedBrandFilter, setSelectedBrandFilter] = useState<string>('');
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<{id: string; brand_name: string}[]>([]);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadBranches();
    loadProducts();
    if (isCustomer() && user?.customer_id) {
      loadCustomerData();
    }
  }, []);

  useEffect(() => {
    if (customerSearch.length >= 2) {
      searchCustomers(customerSearch);
    } else {
      setCustomers([]);
    }
  }, [customerSearch]);

  useEffect(() => {
    if (productSearch.length >= 2) {
      filterProducts(productSearch);
    } else {
      setFilteredProducts([]);
    }
  }, [productSearch, selectedBrandFilter]);

  const loadBranches = async () => {
    const { data } = await supabase
      .from('branch_master_tbl')
      .select('id, branch_code, branch_name')
      .eq('is_active', true)
      .order('branch_name')
      .limit(100);

    if (data) {
      setBranches(data);
      if (data.length > 0) {
        setSelectedBranch(data[0].id);
      }
    }
  };

  const loadCustomerData = async () => {
    if (user?.customer_id) {
      const { data } = await supabase
        .from('customer_master_tbl')
        .select('id, customer_code, customer_name, mobile_no, customer_type')
        .eq('id', user.customer_id)
        .maybeSingle();

      if (data) {
        setSelectedCustomer(data);
      }
    }
  };

  const loadProducts = async () => {
    const [productsData, brandsData] = await Promise.all([
      supabase
        .from('product_master_tbl')
        .select(`
          id,
          product_code,
          product_name,
          gst_rate,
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
        brand_name: (p.brand_master_tbl as any)?.brand_name || '',
        gst_rate: p.gst_rate || 0
      }));
      setProducts(productsWithBrand);
    }

    if (brandsData.data) {
      setBrands(brandsData.data);
    }
  };

  const searchCustomers = async (search: string) => {
    const { data } = await supabase
      .from('customer_master_tbl')
      .select('id, customer_code, customer_name, mobile_no, customer_type')
      .eq('is_active', true)
      .or(`customer_code.ilike.%${search}%,customer_name.ilike.%${search}%`)
      .limit(10);

    if (data) {
      setCustomers(data);
    }
  };

  const selectCustomer = async (customer: Customer) => {
    setSelectedCustomer(customer);
    setCustomerSearch(`${customer.customer_code} - ${customer.customer_name}`);
    setCustomers([]);

    const { data } = await supabase
      .from('route_customer_mapping_tbl')
      .select(`
        route_id,
        route_master_tbl (route_code, route_name)
      `)
      .eq('customer_id', customer.id)
      .eq('is_active', true)
      .maybeSingle();

    if (data && data.route_master_tbl) {
      const route = data.route_master_tbl as any;
      setCustomerRoute(`${route.route_code} - ${route.route_name}`);
    } else {
      setCustomerRoute('No route assigned');
    }
  };

  const filterProducts = (search: string) => {
    let filtered = products;

    if (selectedBrandFilter) {
      filtered = filtered.filter(p => p.brand_id === selectedBrandFilter);
    }

    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(p =>
        p.product_code.toLowerCase().includes(searchLower) ||
        p.product_name.toLowerCase().includes(searchLower)
      );
    }

    setFilteredProducts(filtered.slice(0, 20));
  };

  const addProductLine = async (product: Product) => {
    const { data: priceData } = await supabase
      .from('product_price_tbl')
      .select('price, discount_percentage')
      .eq('product_id', product.id)
      .eq('customer_type', selectedCustomer?.customer_type || 'retail')
      .eq('is_active', true)
      .lte('effective_from', orderDate)
      .or(`effective_to.is.null,effective_to.gte.${orderDate}`)
      .order('effective_from', { ascending: false })
      .limit(1)
      .maybeSingle();

    const price = priceData?.price || 0;
    const discountPct = priceData?.discount_percentage || 0;

    const today = new Date().toISOString().split('T')[0];
    const { data: schemesData } = await supabase
      .from('scheme_master_tbl')
      .select('scheme_name, remarks')
      .eq('brand_id', product.brand_id)
      .eq('is_active', true)
      .lte('effective_date_from', today)
      .or(`effective_date_to.is.null,effective_date_to.gte.${today}`)
      .or(`product_id.is.null,product_id.eq.${product.id}`)
      .limit(10);

    const schemes = schemesData?.map(s => `${s.scheme_name}: ${s.remarks}`) || [];

    const newLine: OrderLine = {
      id: crypto.randomUUID(),
      product_id: product.id,
      product_code: product.product_code,
      product_name: product.product_name,
      brand_name: product.brand_name || '',
      brand_id: product.brand_id,
      quantity: 1,
      unit_price: price,
      discount_percentage: discountPct,
      discount_amount: 0,
      tax_percentage: product.gst_rate,
      tax_amount: 0,
      line_total: 0,
      notes: '',
      applicable_schemes: schemes
    };

    calculateLineTotal(newLine);
    setOrderLines([...orderLines, newLine]);
    setProductSearch('');
    setShowProductSearch(false);
    setFilteredProducts([]);
  };

  const calculateLineTotal = (line: OrderLine) => {
    const baseAmount = line.quantity * line.unit_price;
    line.discount_amount = (baseAmount * line.discount_percentage) / 100;
    const afterDiscount = baseAmount - line.discount_amount;
    line.tax_amount = (afterDiscount * line.tax_percentage) / 100;
    line.line_total = afterDiscount + line.tax_amount;
  };

  const updateOrderLine = (id: string, field: keyof OrderLine, value: any) => {
    setOrderLines(orderLines.map(line => {
      if (line.id === id) {
        const updated = { ...line, [field]: value };
        calculateLineTotal(updated);
        return updated;
      }
      return line;
    }));
  };

  const removeOrderLine = (id: string) => {
    setOrderLines(orderLines.filter(line => line.id !== id));
  };

  const calculateTotals = () => {
    const totalBeforeGst = orderLines.reduce((sum, line) => {
      const baseAmount = line.quantity * line.unit_price;
      return sum + (baseAmount - line.discount_amount);
    }, 0);

    const totalGst = orderLines.reduce((sum, line) => sum + line.tax_amount, 0);
    const grandTotal = orderLines.reduce((sum, line) => sum + line.line_total, 0);

    return { totalBeforeGst, totalGst, grandTotal };
  };

  const saveOrder = async () => {
    if (!selectedCustomer) {
      setMessage('Please select a customer');
      return;
    }

    if (orderLines.length === 0) {
      setMessage('Please add at least one product');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const gpsLocation = await getGPSLocation();
      if (gpsLocation && user?.id) {
        await updateUserLocation(user.id, gpsLocation.latitude, gpsLocation.longitude);
      } else if (user?.id) {
        await updateUserActivity(user.id);
      }

      const totals = calculateTotals();

      const { data: orderNoData, error: orderNoError } = await supabase.rpc('generate_document_number', { doc_type: 'SO' });

      if (orderNoError) {
        throw new Error('Failed to generate order number: ' + orderNoError.message);
      }

      const orderNo = orderNoData;

      const { data: routeMapping } = await supabase
        .from('route_customer_mapping_tbl')
        .select('route_id')
        .eq('customer_id', selectedCustomer.id)
        .eq('is_active', true)
        .maybeSingle();

      const orderHeader = {
        order_no: orderNo,
        order_date: orderDate,
        customer_id: selectedCustomer.id,
        branch_id: selectedBranch || null,
        route_id: routeMapping?.route_id || null,
        field_staff_id: user?.id,
        order_status: 'confirmed',
        total_amount: totals.totalBeforeGst + totals.totalGst,
        discount_amount: orderLines.reduce((sum, line) => sum + line.discount_amount, 0),
        tax_amount: totals.totalGst,
        net_amount: totals.grandTotal,
        payment_terms: paymentType,
        notes: `Order Type: ${orderType}, Transport: ${modeOfTransport}`,
        created_by: user?.id
      };

      const { data: orderData, error: orderError } = await supabase
        .from('sale_order_header_tbl')
        .insert([orderHeader])
        .select()
        .single();

      if (orderError) throw orderError;

      const orderDetails = orderLines.map((line, index) => ({
        order_id: orderData.id,
        line_no: index + 1,
        product_id: line.product_id,
        brand_id: products.find(p => p.id === line.product_id)?.brand_id,
        quantity: line.quantity,
        unit_price: line.unit_price,
        discount_percentage: line.discount_percentage,
        discount_amount: line.discount_amount,
        tax_percentage: line.tax_percentage,
        tax_amount: line.tax_amount,
        line_total: line.line_total,
        notes: line.notes
      }));

      const { error: detailError } = await supabase
        .from('sale_order_detail_tbl')
        .insert(orderDetails);

      if (detailError) throw detailError;

      setMessage(`Order ${orderNo} saved successfully!`);

      setSelectedCustomer(null);
      setCustomerSearch('');
      setCustomerRoute('');
      setOrderLines([]);
      setOrderType('Visit Order');
      setPaymentType('Cash on Delivery');
      setModeOfTransport('Own Vehicle');

    } catch (error) {
      console.error('Error saving order:', error);
      setMessage('Error saving order. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const totals = calculateTotals();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-7xl mx-auto">
        <div className="sticky top-0 z-20 bg-white border-b border-slate-200 shadow-sm">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg shadow-lg">
                  <ShoppingCart className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-slate-800">New Sales Order</h1>
                  <p className="text-sm text-slate-600">Create a new order for your customers</p>
                </div>
              </div>
              <button
                onClick={saveOrder}
                disabled={saving || !selectedCustomer || orderLines.length === 0}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                <Save className="w-5 h-5" />
                {saving ? 'Saving...' : 'Save Order'}
              </button>
            </div>

            {message && (
              <div className={`mt-4 p-4 rounded-lg flex items-center gap-2 ${message.includes('Error') ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'}`}>
                {message.includes('Error') ? <X className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
                <span className="font-medium">{message}</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-slate-200 px-6 py-4">
                  <div className="flex items-center gap-2">
                    <User className="w-5 h-5 text-blue-600" />
                    <h2 className="text-lg font-semibold text-slate-800">Customer Information</h2>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <div className="relative">
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Search Customer *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="Type customer code or name..."
                        disabled={isCustomer()}
                        className="w-full px-4 py-3 pl-11 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-slate-50"
                      />
                      <Search className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                    </div>
                    {customers.length > 0 && (
                      <div className="absolute z-50 w-full mt-2 bg-white border border-slate-300 rounded-lg shadow-2xl max-h-96 overflow-y-auto">
                        {customers.map(customer => (
                          <button
                            key={customer.id}
                            onClick={() => selectCustomer(customer)}
                            className="w-full px-4 py-3 text-left hover:bg-blue-50 transition border-b border-slate-100 last:border-0"
                          >
                            <div className="font-semibold text-slate-800">
                              {customer.customer_code} - {customer.customer_name}
                            </div>
                            <div className="text-sm text-slate-600 mt-1">
                              {customer.mobile_no} · {customer.customer_type}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {selectedCustomer && (
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs font-medium text-slate-600 mb-1">Customer Code</p>
                          <p className="text-sm font-semibold text-slate-800">{selectedCustomer.customer_code}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-600 mb-1">Customer Name</p>
                          <p className="text-sm font-semibold text-slate-800">{selectedCustomer.customer_name}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-600 mb-1">Mobile</p>
                          <p className="text-sm font-semibold text-slate-800">{selectedCustomer.mobile_no}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-600 mb-1">Type</p>
                          <p className="text-sm font-semibold text-slate-800">{selectedCustomer.customer_type}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                        <MapPin className="w-4 h-4" />
                        Customer Route
                      </label>
                      <input
                        type="text"
                        value={customerRoute}
                        disabled
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                        <User className="w-4 h-4" />
                        Field Staff
                      </label>
                      <input
                        type="text"
                        value={user?.full_name || ''}
                        disabled
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-slate-200 px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Package className="w-5 h-5 text-purple-600" />
                      <h2 className="text-lg font-semibold text-slate-800">Order Items</h2>
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded-full">
                        {orderLines.length} items
                      </span>
                    </div>
                    <button
                      onClick={() => setShowProductSearch(!showProductSearch)}
                      className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 transition shadow-md text-sm font-medium"
                    >
                      <Plus className="w-4 h-4" />
                      Add Product
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  {showProductSearch && (
                    <div className="mb-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
                      <div className="space-y-3 mb-3">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            Filter by Brand
                          </label>
                          <select
                            value={selectedBrandFilter}
                            onChange={(e) => setSelectedBrandFilter(e.target.value)}
                            className="w-full px-4 py-3 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none bg-white"
                          >
                            <option value="">All Brands</option>
                            {brands.map((brand) => (
                              <option key={brand.id} value={brand.id}>
                                {brand.brand_name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            Search Products
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              value={productSearch}
                              onChange={(e) => setProductSearch(e.target.value)}
                              placeholder="Search by product code or name..."
                              className="w-full px-4 py-3 pl-11 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                              autoFocus
                            />
                            <Search className="absolute left-3 top-3.5 w-5 h-5 text-purple-400" />
                          </div>
                        </div>
                      </div>

                      {filteredProducts.length > 0 && (
                        <div className="mt-3 max-h-48 overflow-y-auto bg-white rounded-lg border border-purple-200">
                          {filteredProducts.map(product => (
                            <button
                              key={product.id}
                              onClick={() => addProductLine(product)}
                              className="w-full px-4 py-3 text-left hover:bg-purple-50 transition border-b border-slate-100 last:border-0"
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
                  )}

                  {orderLines.length === 0 ? (
                    <div className="text-center py-16">
                      <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-500 text-lg font-medium">No items added yet</p>
                      <p className="text-slate-400 text-sm mt-1">Click "Add Product" to start building your order</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {orderLines.map((line) => (
                        <div
                          key={line.id}
                          className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-4 border border-slate-200 hover:shadow-md transition"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="font-semibold text-slate-800">{line.product_name}</div>
                              <div className="text-sm text-slate-600 mt-1">
                                {line.product_code} · {line.brand_name}
                              </div>
                              {line.applicable_schemes && line.applicable_schemes.length > 0 && (
                                <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-md">
                                  <div className="flex items-start gap-2">
                                    <Gift className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                                    <div className="text-xs text-amber-800">
                                      <div className="font-semibold mb-1">Active Schemes:</div>
                                      <ul className="space-y-1">
                                        {line.applicable_schemes.map((scheme, idx) => (
                                          <li key={idx} className="leading-snug">• {scheme}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                            <button
                              onClick={() => removeOrderLine(line.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">Quantity</label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={line.quantity}
                                onChange={(e) => updateOrderLine(line.id, 'quantity', parseFloat(e.target.value) || 0)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">Unit Price</label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={line.unit_price}
                                onChange={(e) => updateOrderLine(line.id, 'unit_price', parseFloat(e.target.value) || 0)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">Discount %</label>
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={line.discount_percentage}
                                onChange={(e) => updateOrderLine(line.id, 'discount_percentage', parseFloat(e.target.value) || 0)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">Line Total</label>
                              <div className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-semibold text-slate-800">
                                ₹{line.line_total.toFixed(2)}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-3 mt-3">
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">Disc. Amt</label>
                              <div className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-700">
                                ₹{line.discount_amount.toFixed(2)}
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">Tax %</label>
                              <div className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-700">
                                {line.tax_percentage.toFixed(2)}%
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">Tax Amt</label>
                              <div className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-700">
                                ₹{line.tax_amount.toFixed(2)}
                              </div>
                            </div>
                          </div>

                          <div className="mt-3">
                            <label className="block text-xs font-medium text-slate-600 mb-1">Notes</label>
                            <input
                              type="text"
                              value={line.notes}
                              onChange={(e) => updateOrderLine(line.id, 'notes', e.target.value)}
                              placeholder="Add notes for this item..."
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden sticky top-24">
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-slate-200 px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-green-600" />
                    <h2 className="text-lg font-semibold text-slate-800">Order Details</h2>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Branch *
                    </label>
                    <select
                      value={selectedBranch}
                      onChange={(e) => setSelectedBranch(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    >
                      <option value="">Select Branch</option>
                      {branches.map(branch => (
                        <option key={branch.id} value={branch.id}>
                          {branch.branch_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                      <Calendar className="w-4 h-4" />
                      Order Date *
                    </label>
                    <input
                      type="date"
                      value={orderDate}
                      onChange={(e) => setOrderDate(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Order Type *
                    </label>
                    <select
                      value={orderType}
                      onChange={(e) => setOrderType(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    >
                      <option>Phone Order</option>
                      <option>Visit Order</option>
                    </select>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                      <CreditCard className="w-4 h-4" />
                      Payment Type *
                    </label>
                    <select
                      value={paymentType}
                      onChange={(e) => setPaymentType(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    >
                      <option>Payment Against Proforma</option>
                      <option>Cash on Delivery</option>
                      <option>CD Payment</option>
                      <option>Credit</option>
                    </select>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                      <Truck className="w-4 h-4" />
                      Mode of Transport *
                    </label>
                    <select
                      value={modeOfTransport}
                      onChange={(e) => setModeOfTransport(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                    >
                      <option>Cargo</option>
                      <option>Courier</option>
                      <option>Own Vehicle</option>
                      <option>Customer will Come and Pick</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg border border-blue-700 overflow-hidden">
                <div className="px-6 py-4 border-b border-blue-500">
                  <div className="flex items-center gap-2 text-white">
                    <DollarSign className="w-5 h-5" />
                    <h2 className="text-lg font-semibold">Order Summary</h2>
                  </div>
                </div>

                <div className="p-6 space-y-3 text-white">
                  <div className="flex justify-between items-center pb-3 border-b border-blue-500">
                    <span className="text-blue-100">Subtotal</span>
                    <span className="font-semibold text-lg">₹{totals.totalBeforeGst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-blue-500">
                    <span className="text-blue-100">Total GST</span>
                    <span className="font-semibold text-lg">₹{totals.totalGst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-xl font-bold">Grand Total</span>
                    <span className="text-2xl font-bold">₹{totals.grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
