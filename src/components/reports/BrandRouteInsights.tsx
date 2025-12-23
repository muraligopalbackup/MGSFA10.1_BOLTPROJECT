import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Calendar, Download, Filter, Award, MapPin, TrendingUp, Package, ChevronDown, ChevronRight, Search } from 'lucide-react';

interface RouteData {
  route_id: string;
  route_name: string;
  route_code: string;
  total_quantity: number;
  total_amount: number;
  invoice_count: number;
}

interface BrandData {
  brand_id: string;
  brand_name: string;
  total_quantity: number;
  total_amount: number;
  routes: RouteData[];
  expanded: boolean;
}

interface Branch {
  id: string;
  branch_name: string;
}

export default function BrandRouteInsights() {
  const [brandData, setBrandData] = useState<BrandData[]>([]);
  const [loading, setLoading] = useState(false);

  const [branches, setBranches] = useState<Branch[]>([]);

  const [branchFilter, setBranchFilter] = useState('all');
  const [brandSearch, setBrandSearch] = useState('');
  const [routeSearch, setRouteSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    fetchBranches();
  }, []);

  const handleLoadData = () => {
    fetchBrandRouteData();
  };

  const fetchBranches = async () => {
    const { data } = await supabase
      .from('branch_master_tbl')
      .select('id, branch_name')
      .eq('is_active', true)
      .order('branch_name');

    if (data) setBranches(data);
  };

  const fetchBrandRouteData = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('sales_inv_dtl_tbl')
        .select(`
          quantity,
          line_total,
          brand_id,
          brand_master_tbl(brand_name),
          sales_inv_hdr_tbl(
            invoice_date,
            branch_id,
            customer_id
          )
        `);

      const { data, error } = await query;

      if (error) {
        console.error('Query error:', error);
        alert('Error loading data: ' + error.message);
        setLoading(false);
        return;
      }

      if (data) {
        const filteredData = data.filter((item: any) => {
          const invoiceDate = item.sales_inv_hdr_tbl?.invoice_date;
          const branchId = item.sales_inv_hdr_tbl?.branch_id;

          if (branchFilter !== 'all' && branchId !== branchFilter) {
            return false;
          }

          if (dateFrom && invoiceDate < dateFrom) {
            return false;
          }

          if (dateTo && invoiceDate > dateTo) {
            return false;
          }

          return true;
        });

        const customerIds = [...new Set(filteredData.map((item: any) => item.sales_inv_hdr_tbl?.customer_id).filter(Boolean))];

        if (customerIds.length === 0) {
          alert('No data found. Try adjusting your filters or leave date filters empty.');
          setBrandData([]);
          setLoading(false);
          return;
        }

        const batchSize = 100;
        const allRouteMappings: any[] = [];

        for (let i = 0; i < customerIds.length; i += batchSize) {
          const batch = customerIds.slice(i, i + batchSize);
          const { data } = await supabase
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

          if (data) allRouteMappings.push(...data);
        }

        const routeMappings = allRouteMappings;

        const customerRouteMap = new Map();
        routeMappings?.forEach((mapping: any) => {
          customerRouteMap.set(mapping.customer_id, {
            route_id: mapping.route_id,
            route_name: mapping.route_master_tbl?.route_name || '-',
            route_code: mapping.route_master_tbl?.route_code || '-',
          });
        });

        const brandMap = new Map<string, any>();

        filteredData.forEach((detail: any) => {
          const brandId = detail.brand_id;
          const brandName = detail.brand_master_tbl?.brand_name || '-';
          const customerId = detail.sales_inv_hdr_tbl?.customer_id;

          if (!brandId || !customerId) return;

          const routeInfo = customerRouteMap.get(customerId);
          if (!routeInfo) return;

          if (!brandMap.has(brandId)) {
            brandMap.set(brandId, {
              brand_id: brandId,
              brand_name: brandName,
              total_quantity: 0,
              total_amount: 0,
              routes: new Map(),
              expanded: false,
            });
          }

          const brand = brandMap.get(brandId);
          brand.total_quantity += Number(detail.quantity) || 0;
          brand.total_amount += Number(detail.line_total) || 0;

          const routeId = routeInfo.route_id;
          if (!brand.routes.has(routeId)) {
            brand.routes.set(routeId, {
              route_id: routeId,
              route_name: routeInfo.route_name,
              route_code: routeInfo.route_code,
              total_quantity: 0,
              total_amount: 0,
              invoice_count: 0,
            });
          }

          const route = brand.routes.get(routeId);
          route.total_quantity += Number(detail.quantity) || 0;
          route.total_amount += Number(detail.line_total) || 0;
          route.invoice_count++;
        });

        const brands = Array.from(brandMap.values()).map(b => ({
          ...b,
          routes: Array.from(b.routes.values()).sort((a: any, b: any) => b.total_amount - a.total_amount),
        })).sort((a: any, b: any) => b.total_amount - a.total_amount);

        setBrandData(brands);
      }
    } catch (error) {
      console.error('Error fetching brand route data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredBrands = () => {
    let filtered = [...brandData];

    if (brandSearch.trim()) {
      const searchLower = brandSearch.toLowerCase();
      filtered = filtered.filter(brand =>
        brand.brand_name.toLowerCase().includes(searchLower)
      );
    }

    if (routeSearch.trim()) {
      const searchLower = routeSearch.toLowerCase();
      filtered = filtered.map(brand => ({
        ...brand,
        routes: brand.routes.filter(route =>
          route.route_name.toLowerCase().includes(searchLower) ||
          route.route_code.toLowerCase().includes(searchLower)
        ),
      })).filter(brand => brand.routes.length > 0);
    }

    return filtered;
  };

  const displayedBrands = getFilteredBrands();

  const toggleBrand = (brandId: string) => {
    setBrandData(prev =>
      prev.map(brand =>
        brand.brand_id === brandId
          ? { ...brand, expanded: !brand.expanded }
          : brand
      )
    );
  };

  const exportToCSV = () => {
    const lines: string[] = [];
    lines.push('Brand,Route Code,Route Name,Quantity,Amount,Invoices');

    displayedBrands.forEach(brand => {
      brand.routes.forEach(route => {
        lines.push([
          brand.brand_name,
          route.route_code,
          route.route_name,
          route.total_quantity,
          route.total_amount.toFixed(2),
          route.invoice_count,
        ].join(','));
      });
    });

    const csvContent = lines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brand_route_insights_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const totals = {
    totalBrands: displayedBrands.length,
    totalQuantity: displayedBrands.reduce((sum, b) => sum + b.total_quantity, 0),
    totalAmount: displayedBrands.reduce((sum, b) => sum + b.total_amount, 0),
    totalRoutes: new Set(displayedBrands.flatMap(b => b.routes.map(r => r.route_id))).size,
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
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Brand-Route Insights</h1>
          <p className="text-slate-600">Brand performance analysis across delivery routes</p>
        </div>
        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-blue-100 text-sm">Total Brands</p>
            <Award className="w-5 h-5 text-blue-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalBrands}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-green-100 text-sm">Active Routes</p>
            <MapPin className="w-5 h-5 text-green-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalRoutes}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-orange-100 text-sm">Total Quantity</p>
            <Package className="w-5 h-5 text-orange-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalQuantity.toLocaleString()}</p>
        </div>

        <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-cyan-100 text-sm">Total Revenue</p>
            <TrendingUp className="w-5 h-5 text-cyan-200" />
          </div>
          <p className="text-3xl font-bold">₹{(totals.totalAmount / 1000).toFixed(1)}K</p>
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
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
                placeholder="Search brands..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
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
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                placeholder="From Date"
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                placeholder="To Date"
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
          <div className="space-y-2">
            {displayedBrands.map((brand) => (
              <div key={brand.brand_id} className="border border-slate-200 rounded-lg overflow-hidden">
                <div
                  onClick={() => toggleBrand(brand.brand_id)}
                  className="flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 cursor-pointer transition"
                >
                  <div className="flex items-center gap-3">
                    {brand.expanded ? (
                      <ChevronDown className="w-5 h-5 text-slate-600" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-600" />
                    )}
                    <Award className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="font-semibold text-slate-800">{brand.brand_name}</h3>
                      <p className="text-xs text-slate-500">{brand.routes.length} routes</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Quantity</p>
                      <p className="font-semibold text-slate-800">{brand.total_quantity.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Revenue</p>
                      <p className="font-semibold text-slate-800">
                        ₹{brand.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                </div>

                {brand.expanded && (
                  <div className="bg-white p-4">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-200">
                          <th className="text-left py-2 px-3 text-sm font-semibold text-slate-700">Route Code</th>
                          <th className="text-left py-2 px-3 text-sm font-semibold text-slate-700">Route Name</th>
                          <th className="text-right py-2 px-3 text-sm font-semibold text-slate-700">Quantity</th>
                          <th className="text-right py-2 px-3 text-sm font-semibold text-slate-700">Revenue</th>
                          <th className="text-right py-2 px-3 text-sm font-semibold text-slate-700">Invoices</th>
                        </tr>
                      </thead>
                      <tbody>
                        {brand.routes.map((route) => (
                          <tr key={route.route_id} className="border-b border-slate-100">
                            <td className="py-2 px-3 text-sm font-mono text-slate-600">{route.route_code}</td>
                            <td className="py-2 px-3 text-sm text-slate-600">{route.route_name}</td>
                            <td className="py-2 px-3 text-sm text-right text-slate-600">
                              {route.total_quantity.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-sm text-right font-medium text-slate-700">
                              ₹{route.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-2 px-3 text-sm text-right text-slate-600">{route.invoice_count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}

            {displayedBrands.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <p className="text-lg font-medium">
                  {brandSearch || routeSearch ? 'No data matches your search' : 'No brand data found'}
                </p>
                <p className="text-sm mt-1">
                  {brandSearch || routeSearch ? 'Try different search terms' : 'Try adjusting your filters'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
