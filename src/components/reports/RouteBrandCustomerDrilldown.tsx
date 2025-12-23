import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Calendar, Download, Filter, MapPin, Award, User, ChevronRight, ChevronDown, Search, TrendingUp, AlertCircle } from 'lucide-react';

interface CustomerData {
  customer_id: string;
  customer_code: string;
  customer_name: string;
  total_qty: number;
  total_ltr: number;
  total_amount: number;
  invoice_count: number;
  has_purchase: boolean;
}

interface BrandData {
  brand_id: string;
  brand_name: string;
  total_qty: number;
  total_ltr: number;
  total_amount: number;
  customers: CustomerData[];
  potential_customers: CustomerData[];
  expanded: boolean;
}

interface RouteData {
  route_id: string;
  route_name: string;
  route_code: string;
  total_qty: number;
  total_ltr: number;
  total_amount: number;
  brands: BrandData[];
  total_customers: number;
  active_customers: number;
  potential_customers: number;
  expanded: boolean;
}

interface Branch {
  id: string;
  branch_name: string;
}

export default function RouteBrandCustomerDrilldown() {
  const [routeData, setRouteData] = useState<RouteData[]>([]);
  const [loading, setLoading] = useState(false);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchFilter, setBranchFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [routeSearch, setRouteSearch] = useState('');
  const [brandSearch, setBrandSearch] = useState('');

  useEffect(() => {
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    const { data } = await supabase
      .from('branch_master_tbl')
      .select('id, branch_name')
      .eq('is_active', true)
      .order('branch_name');

    if (data) setBranches(data);
  };

  const handleLoadData = () => {
    fetchLubeInsights();
  };

  const fetchLubeInsights = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('sales_inv_dtl_tbl')
        .select(`
          quantity,
          line_total,
          brand_id,
          product_id,
          brand_master_tbl(brand_name),
          product_master_tbl(qty_in_ltr, product_name),
          sales_inv_hdr_tbl(
            id,
            invoice_date,
            branch_id,
            customer_id
          )
        `);

      const { data, error } = await query;

      if (error) {
        console.error('Query error:', error);
        setLoading(false);
        return;
      }

      if (data) {
        let filteredData = data.filter((item: any) => {
          const invoiceDate = item.sales_inv_hdr_tbl?.invoice_date;
          const branchId = item.sales_inv_hdr_tbl?.branch_id;
          const qtyInLtr = item.product_master_tbl?.qty_in_ltr || 0;

          if (qtyInLtr <= 0) return false;
          if (branchFilter !== 'all' && branchId !== branchFilter) return false;
          if (dateFrom && invoiceDate < dateFrom) return false;
          if (dateTo && invoiceDate > dateTo) return false;

          return true;
        });

        const customerIds = [...new Set(filteredData.map((item: any) => item.sales_inv_hdr_tbl?.customer_id).filter(Boolean))];

        if (customerIds.length === 0) {
          setRouteData([]);
          setLoading(false);
          return;
        }

        const batchSize = 100;
        const allRouteMappings: any[] = [];

        for (let i = 0; i < customerIds.length; i += batchSize) {
          const batch = customerIds.slice(i, i + batchSize);
          const { data: mappingData } = await supabase
            .from('route_customer_mapping_tbl')
            .select(`
              customer_id,
              route_id,
              route_master_tbl(
                id,
                route_name,
                route_code
              )
            `)
            .in('customer_id', batch)
            .eq('is_active', true);

          if (mappingData) allRouteMappings.push(...mappingData);
        }

        const customerRouteMap = new Map();
        const routeCustomerMap = new Map<string, Set<string>>();

        allRouteMappings.forEach((mapping: any) => {
          customerRouteMap.set(mapping.customer_id, {
            route_id: mapping.route_id,
            route_name: mapping.route_master_tbl?.route_name || '-',
            route_code: mapping.route_master_tbl?.route_code || '-',
          });

          if (!routeCustomerMap.has(mapping.route_id)) {
            routeCustomerMap.set(mapping.route_id, new Set());
          }
          routeCustomerMap.get(mapping.route_id)?.add(mapping.customer_id);
        });

        const routeMap = new Map<string, any>();

        filteredData.forEach((detail: any) => {
          const brandId = detail.brand_id;
          const brandName = detail.brand_master_tbl?.brand_name || '-';
          const customerId = detail.sales_inv_hdr_tbl?.customer_id;

          if (!brandId || !customerId) return;

          const routeInfo = customerRouteMap.get(customerId);
          if (!routeInfo) return;

          const routeId = routeInfo.route_id;

          if (!routeMap.has(routeId)) {
            routeMap.set(routeId, {
              route_id: routeId,
              route_name: routeInfo.route_name,
              route_code: routeInfo.route_code,
              total_qty: 0,
              total_ltr: 0,
              total_amount: 0,
              brands: new Map(),
              customers_with_purchase: new Set(),
              expanded: false,
            });
          }

          const route = routeMap.get(routeId);
          const qty = Number(detail.quantity) || 0;
          const qtyInLtr = Number(detail.product_master_tbl?.qty_in_ltr) || 0;

          route.total_qty += qty;
          route.total_ltr += qty * qtyInLtr;
          route.total_amount += Number(detail.line_total) || 0;
          route.customers_with_purchase.add(customerId);

          if (!route.brands.has(brandId)) {
            route.brands.set(brandId, {
              brand_id: brandId,
              brand_name: brandName,
              total_qty: 0,
              total_ltr: 0,
              total_amount: 0,
              customers: new Map(),
              expanded: false,
            });
          }

          const brand = route.brands.get(brandId);
          brand.total_qty += qty;
          brand.total_ltr += qty * qtyInLtr;
          brand.total_amount += Number(detail.line_total) || 0;

          if (!brand.customers.has(customerId)) {
            brand.customers.set(customerId, {
              customer_id: customerId,
              total_qty: 0,
              total_ltr: 0,
              total_amount: 0,
              invoice_count: 0,
            });
          }

          const customer = brand.customers.get(customerId);
          customer.total_qty += qty;
          customer.total_ltr += qty * qtyInLtr;
          customer.total_amount += Number(detail.line_total) || 0;
          customer.invoice_count++;
        });

        const routeIds = Array.from(routeMap.keys());
        const { data: allCustomersData } = await supabase
          .from('route_customer_mapping_tbl')
          .select(`
            customer_id,
            route_id,
            customer_master_tbl(
              id,
              customer_code,
              customer_name
            )
          `)
          .in('route_id', routeIds)
          .eq('is_active', true);

        const allCustomersMap = new Map<string, Map<string, any>>();
        allCustomersData?.forEach((mapping: any) => {
          if (!allCustomersMap.has(mapping.route_id)) {
            allCustomersMap.set(mapping.route_id, new Map());
          }
          allCustomersMap.get(mapping.route_id)?.set(mapping.customer_id, {
            customer_id: mapping.customer_id,
            customer_code: mapping.customer_master_tbl?.customer_code || '-',
            customer_name: mapping.customer_master_tbl?.customer_name || '-',
          });
        });

        routeMap.forEach((route: any) => {
          const allRouteCustomers = allCustomersMap.get(route.route_id) || new Map();
          const customersWithPurchase = route.customers_with_purchase;

          route.brands.forEach((brand: any) => {
            brand.customers.forEach((customerData: any, customerId: string) => {
              const customerInfo = allRouteCustomers.get(customerId);
              if (customerInfo) {
                customerData.customer_code = customerInfo.customer_code;
                customerData.customer_name = customerInfo.customer_name;
                customerData.has_purchase = true;
              }
            });

            const potentialCustomers: any[] = [];
            allRouteCustomers.forEach((customerInfo: any, customerId: string) => {
              if (!customersWithPurchase.has(customerId)) {
                potentialCustomers.push({
                  customer_id: customerId,
                  customer_code: customerInfo.customer_code,
                  customer_name: customerInfo.customer_name,
                  total_qty: 0,
                  total_ltr: 0,
                  total_amount: 0,
                  invoice_count: 0,
                  has_purchase: false,
                });
              }
            });

            brand.potential_customers = potentialCustomers;
          });

          route.total_customers = allRouteCustomers.size;
          route.active_customers = customersWithPurchase.size;
          route.potential_customers = allRouteCustomers.size - customersWithPurchase.size;
        });

        const routes = Array.from(routeMap.values()).map((r: any) => ({
          ...r,
          brands: Array.from(r.brands.values()).map((b: any) => ({
            ...b,
            customers: Array.from(b.customers.values()).sort((a: any, b: any) => b.total_ltr - a.total_ltr),
          })).sort((a: any, b: any) => b.total_ltr - a.total_ltr),
        })).sort((a: any, b: any) => b.total_ltr - a.total_ltr);

        setRouteData(routes);
      }
    } catch (error) {
      console.error('Error fetching lube insights:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredRoutes = () => {
    let filtered = [...routeData];

    if (routeSearch.trim()) {
      const searchLower = routeSearch.toLowerCase();
      filtered = filtered.filter(route =>
        route.route_name.toLowerCase().includes(searchLower) ||
        route.route_code.toLowerCase().includes(searchLower)
      );
    }

    if (brandSearch.trim()) {
      const searchLower = brandSearch.toLowerCase();
      filtered = filtered.map(route => ({
        ...route,
        brands: route.brands.filter(brand =>
          brand.brand_name.toLowerCase().includes(searchLower)
        ),
      })).filter(route => route.brands.length > 0);
    }

    return filtered;
  };

  const displayedRoutes = getFilteredRoutes();

  const toggleRoute = (routeId: string) => {
    setRouteData(prev =>
      prev.map(route =>
        route.route_id === routeId
          ? { ...route, expanded: !route.expanded }
          : route
      )
    );
  };

  const toggleBrand = (routeId: string, brandId: string) => {
    setRouteData(prev =>
      prev.map(route =>
        route.route_id === routeId
          ? {
              ...route,
              brands: route.brands.map(brand =>
                brand.brand_id === brandId
                  ? { ...brand, expanded: !brand.expanded }
                  : brand
              ),
            }
          : route
      )
    );
  };

  const exportToCSV = () => {
    const lines: string[] = [];
    lines.push('Route Code,Route Name,Brand,Customer Code,Customer Name,Qty,Ltr,Amount,Invoices,Status');

    displayedRoutes.forEach(route => {
      route.brands.forEach(brand => {
        brand.customers.forEach(customer => {
          lines.push([
            route.route_code,
            route.route_name,
            brand.brand_name,
            customer.customer_code,
            customer.customer_name,
            customer.total_qty,
            customer.total_ltr.toFixed(2),
            customer.total_amount.toFixed(2),
            customer.invoice_count,
            'Active',
          ].join(','));
        });

        brand.potential_customers.forEach(customer => {
          lines.push([
            route.route_code,
            route.route_name,
            brand.brand_name,
            customer.customer_code,
            customer.customer_name,
            0,
            0,
            0,
            0,
            'Potential',
          ].join(','));
        });
      });
    });

    const csvContent = lines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lube_insights_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const totals = {
    totalRoutes: displayedRoutes.length,
    totalLtr: displayedRoutes.reduce((sum, r) => sum + r.total_ltr, 0),
    totalAmount: displayedRoutes.reduce((sum, r) => sum + r.total_amount, 0),
    totalCustomers: displayedRoutes.reduce((sum, r) => sum + r.active_customers, 0),
    potentialCustomers: displayedRoutes.reduce((sum, r) => sum + r.potential_customers, 0),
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
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Lube Insights Report</h1>
          <p className="text-slate-600">Route-Brand-Customer analysis for lube products with potential targets</p>
        </div>
        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-blue-100 text-sm">Routes</p>
            <MapPin className="w-5 h-5 text-blue-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalRoutes}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-orange-100 text-sm">Total Litres</p>
            <TrendingUp className="w-5 h-5 text-orange-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalLtr.toFixed(0)}</p>
        </div>

        <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-cyan-100 text-sm">Revenue</p>
            <Award className="w-5 h-5 text-cyan-200" />
          </div>
          <p className="text-3xl font-bold">₹{(totals.totalAmount / 1000).toFixed(0)}K</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-green-100 text-sm">Active Customers</p>
            <User className="w-5 h-5 text-green-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalCustomers}</p>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-amber-100 text-sm">Potential Targets</p>
            <AlertCircle className="w-5 h-5 text-amber-200" />
          </div>
          <p className="text-3xl font-bold">{totals.potentialCustomers}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
        <div className="p-4 border-b border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Branches</option>
                {branches.map(branch => (
                  <option key={branch.id} value={branch.id}>{branch.branch_name}</option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                value={routeSearch}
                onChange={(e) => setRouteSearch(e.target.value)}
                placeholder="Search routes..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
                placeholder="Search brands..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                placeholder="From Date (Optional)"
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                placeholder="To Date (Optional)"
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <button
              onClick={handleLoadData}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:bg-slate-400 disabled:cursor-not-allowed font-medium"
            >
              {loading ? 'Loading...' : 'Load Data'}
            </button>
          </div>
        </div>

        <div className="p-4">
          <div className="space-y-3">
            {displayedRoutes.map((route) => (
              <div key={route.route_id} className="border border-slate-200 rounded-lg overflow-hidden">
                <div
                  onClick={() => toggleRoute(route.route_id)}
                  className="flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 cursor-pointer transition"
                >
                  <div className="flex items-center gap-3">
                    {route.expanded ? (
                      <ChevronDown className="w-5 h-5 text-slate-600" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-600" />
                    )}
                    <MapPin className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="font-semibold text-slate-800">{route.route_name}</h3>
                      <p className="text-xs text-slate-500">
                        {route.route_code} • {route.brands.length} brands • {route.active_customers} active • {route.potential_customers} potential
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Litres</p>
                      <p className="font-semibold text-slate-800">{route.total_ltr.toFixed(0)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Revenue</p>
                      <p className="font-semibold text-slate-800">
                        ₹{route.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
                      </p>
                    </div>
                  </div>
                </div>

                {route.expanded && (
                  <div className="bg-white p-4 space-y-2">
                    {route.brands.map((brand) => (
                      <div key={brand.brand_id} className="border border-slate-200 rounded-lg overflow-hidden">
                        <div
                          onClick={() => toggleBrand(route.route_id, brand.brand_id)}
                          className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 cursor-pointer transition"
                        >
                          <div className="flex items-center gap-2">
                            {brand.expanded ? (
                              <ChevronDown className="w-4 h-4 text-slate-600" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-600" />
                            )}
                            <Award className="w-4 h-4 text-amber-600" />
                            <div>
                              <p className="font-medium text-slate-800">{brand.brand_name}</p>
                              <p className="text-xs text-slate-500">
                                {brand.customers.length} buying • {brand.potential_customers.length} potential
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="text-xs text-slate-600">Litres</p>
                              <p className="text-sm font-semibold text-slate-800">{brand.total_ltr.toFixed(0)}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-slate-600">Revenue</p>
                              <p className="text-sm font-semibold text-slate-800">
                                ₹{brand.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
                              </p>
                            </div>
                          </div>
                        </div>

                        {brand.expanded && (
                          <div className="bg-white p-3">
                            {brand.customers.length > 0 && (
                              <div className="mb-4">
                                <h4 className="text-sm font-semibold text-green-700 mb-2 flex items-center gap-2">
                                  <User className="w-4 h-4" />
                                  Active Customers ({brand.customers.length})
                                </h4>
                                <table className="w-full text-sm">
                                  <thead>
                                    <tr className="border-b border-slate-200">
                                      <th className="text-left py-2 px-2 text-xs font-semibold text-slate-700">Code</th>
                                      <th className="text-left py-2 px-2 text-xs font-semibold text-slate-700">Customer</th>
                                      <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Qty</th>
                                      <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Ltr</th>
                                      <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Amount</th>
                                      <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Invoices</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {brand.customers.map((customer) => (
                                      <tr key={customer.customer_id} className="border-b border-slate-100">
                                        <td className="py-2 px-2 text-xs text-slate-600">{customer.customer_code}</td>
                                        <td className="py-2 px-2 text-xs text-slate-700">{customer.customer_name}</td>
                                        <td className="py-2 px-2 text-xs text-right text-slate-600">{customer.total_qty}</td>
                                        <td className="py-2 px-2 text-xs text-right text-slate-600">{customer.total_ltr.toFixed(2)}</td>
                                        <td className="py-2 px-2 text-xs text-right font-medium text-slate-700">
                                          ₹{customer.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
                                        </td>
                                        <td className="py-2 px-2 text-xs text-right text-slate-600">{customer.invoice_count}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {brand.potential_customers.length > 0 && (
                              <div>
                                <h4 className="text-sm font-semibold text-amber-700 mb-2 flex items-center gap-2">
                                  <AlertCircle className="w-4 h-4" />
                                  Potential Customers - No Lube Purchase ({brand.potential_customers.length})
                                </h4>
                                <table className="w-full text-sm">
                                  <thead>
                                    <tr className="border-b border-slate-200">
                                      <th className="text-left py-2 px-2 text-xs font-semibold text-slate-700">Code</th>
                                      <th className="text-left py-2 px-2 text-xs font-semibold text-slate-700">Customer</th>
                                      <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {brand.potential_customers.map((customer) => (
                                      <tr key={customer.customer_id} className="border-b border-slate-100">
                                        <td className="py-2 px-2 text-xs text-slate-600">{customer.customer_code}</td>
                                        <td className="py-2 px-2 text-xs text-slate-700">{customer.customer_name}</td>
                                        <td className="py-2 px-2 text-xs text-right">
                                          <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded text-xs font-medium">
                                            Target
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {displayedRoutes.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <p className="text-lg font-medium">No lube data found</p>
                <p className="text-sm mt-1">Click Load Data to fetch lube insights</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
