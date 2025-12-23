import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Calendar, Download, Filter, ChevronDown, ChevronRight, Users, TrendingUp, Package, Award, Search } from 'lucide-react';

interface MonthData {
  month: string;
  quantity: number;
  amount: number;
}

interface ProductData {
  product_id: string;
  product_name: string;
  total_quantity: number;
  total_amount: number;
  months: MonthData[];
  expanded: boolean;
}

interface BrandData {
  brand_id: string;
  brand_name: string;
  total_quantity: number;
  total_amount: number;
  products: ProductData[];
  expanded: boolean;
}

interface PartyData {
  customer_id: string;
  customer_name: string;
  total_quantity: number;
  total_amount: number;
  brands: BrandData[];
  expanded: boolean;
}

interface Branch {
  id: string;
  branch_name: string;
}

export default function PartyWiseDrillDown() {
  const [partyData, setPartyData] = useState<PartyData[]>([]);
  const [loading, setLoading] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchFilter, setBranchFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');

  useEffect(() => {
    fetchBranches();
  }, []);

  const handleLoadData = () => {
    fetchPartyData();
  };

  const fetchBranches = async () => {
    const { data } = await supabase
      .from('branch_master_tbl')
      .select('id, branch_name')
      .eq('is_active', true)
      .order('branch_name');

    if (data) setBranches(data);
  };

  const fetchPartyData = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('sales_inv_dtl_tbl')
        .select(`
          quantity,
          unit_price,
          line_total,
          brand_id,
          product_id,
          brand_master_tbl!sales_inv_dtl_tbl_brand_id_fkey (brand_name),
          product_master_tbl!sales_inv_dtl_tbl_product_id_fkey (product_name),
          sales_inv_hdr_tbl!sales_inv_dtl_tbl_invoice_id_fkey (
            invoice_date,
            branch_id,
            customer_id,
            customer_master_tbl!sales_inv_hdr_tbl_customer_id_fkey (customer_name)
          )
        `);

      const { data } = await query;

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

        const partyMap = new Map<string, any>();

        filteredData.forEach((detail: any) => {
          const customerId = detail.sales_inv_hdr_tbl?.customer_id;
          const customerName = detail.sales_inv_hdr_tbl?.customer_master_tbl?.customer_name || '-';
          const brandId = detail.brand_id;
          const brandName = detail.brand_master_tbl?.brand_name || '-';
          const productId = detail.product_id;
          const productName = detail.product_master_tbl?.product_name || '-';
          const invoiceDate = detail.sales_inv_hdr_tbl?.invoice_date;
          const month = invoiceDate ? invoiceDate.substring(0, 7) : '';

          if (!customerId || !brandId || !productId) return;

          if (!partyMap.has(customerId)) {
            partyMap.set(customerId, {
              customer_id: customerId,
              customer_name: customerName,
              total_quantity: 0,
              total_amount: 0,
              brands: new Map(),
              expanded: false,
            });
          }

          const party = partyMap.get(customerId);
          party.total_quantity += detail.quantity || 0;
          party.total_amount += detail.line_total || 0;

          if (!party.brands.has(brandId)) {
            party.brands.set(brandId, {
              brand_id: brandId,
              brand_name: brandName,
              total_quantity: 0,
              total_amount: 0,
              products: new Map(),
              expanded: false,
            });
          }

          const brand = party.brands.get(brandId);
          brand.total_quantity += detail.quantity || 0;
          brand.total_amount += detail.line_total || 0;

          if (!brand.products.has(productId)) {
            brand.products.set(productId, {
              product_id: productId,
              product_name: productName,
              total_quantity: 0,
              total_amount: 0,
              months: new Map(),
              expanded: false,
            });
          }

          const product = brand.products.get(productId);
          product.total_quantity += detail.quantity || 0;
          product.total_amount += detail.line_total || 0;

          if (!product.months.has(month)) {
            product.months.set(month, {
              month: month,
              quantity: 0,
              amount: 0,
            });
          }

          const monthData = product.months.get(month);
          monthData.quantity += detail.quantity || 0;
          monthData.amount += detail.line_total || 0;
        });

        const parties = Array.from(partyMap.values()).map(p => ({
          ...p,
          brands: Array.from(p.brands.values()).map((b: any) => ({
            ...b,
            products: Array.from(b.products.values()).map((pr: any) => ({
              ...pr,
              months: Array.from(pr.months.values()).sort((a: any, b: any) => a.month.localeCompare(b.month)),
            })).sort((a: any, b: any) => b.total_amount - a.total_amount),
          })).sort((a: any, b: any) => b.total_amount - a.total_amount),
        })).sort((a: any, b: any) => b.total_amount - a.total_amount);

        setPartyData(parties);
      }
    } catch (error) {
      console.error('Error fetching party data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredParties = () => {
    if (!customerSearch.trim()) return partyData;

    const searchLower = customerSearch.toLowerCase();
    return partyData.filter(party =>
      party.customer_name.toLowerCase().includes(searchLower)
    );
  };

  const displayedParties = getFilteredParties();

  const toggleParty = (customerId: string) => {
    setPartyData(prev =>
      prev.map(party =>
        party.customer_id === customerId
          ? { ...party, expanded: !party.expanded }
          : party
      )
    );
  };

  const toggleBrand = (customerId: string, brandId: string) => {
    setPartyData(prev =>
      prev.map(party =>
        party.customer_id === customerId
          ? {
              ...party,
              brands: party.brands.map(brand =>
                brand.brand_id === brandId
                  ? { ...brand, expanded: !brand.expanded }
                  : brand
              ),
            }
          : party
      )
    );
  };

  const toggleProduct = (customerId: string, brandId: string, productId: string) => {
    setPartyData(prev =>
      prev.map(party =>
        party.customer_id === customerId
          ? {
              ...party,
              brands: party.brands.map(brand =>
                brand.brand_id === brandId
                  ? {
                      ...brand,
                      products: brand.products.map(product =>
                        product.product_id === productId
                          ? { ...product, expanded: !product.expanded }
                          : product
                      ),
                    }
                  : brand
              ),
            }
          : party
      )
    );
  };

  const exportToCSV = () => {
    const rows: string[][] = [
      ['Party', 'Brand', 'Product', 'Month', 'Quantity', 'Amount']
    ];

    displayedParties.forEach(party => {
      party.brands.forEach(brand => {
        brand.products.forEach(product => {
          product.months.forEach(month => {
            rows.push([
              party.customer_name,
              brand.brand_name,
              product.product_name,
              month.month,
              month.quantity.toString(),
              month.amount.toFixed(2),
            ]);
          });
        });
      });
    });

    const csvContent = rows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `party_wise_drilldown_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const totals = {
    totalParties: displayedParties.length,
    totalQuantity: displayedParties.reduce((sum, p) => sum + p.total_quantity, 0),
    totalAmount: displayedParties.reduce((sum, p) => sum + p.total_amount, 0),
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
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Party-Wise Drill Down</h1>
          <p className="text-slate-600">Detailed analysis by party, brand, product and month</p>
        </div>
        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-blue-100 text-sm">Total Parties</p>
            <Users className="w-5 h-5 text-blue-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalParties}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-green-100 text-sm">Total Quantity</p>
            <Package className="w-5 h-5 text-green-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalQuantity.toLocaleString()}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-orange-100 text-sm">Total Revenue</p>
            <TrendingUp className="w-5 h-5 text-orange-200" />
          </div>
          <p className="text-3xl font-bold">₹{(totals.totalAmount / 1000).toFixed(1)}K</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
        <div className="p-4 border-b border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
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
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customers..."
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
            {displayedParties.map((party) => (
              <div key={party.customer_id} className="border border-slate-200 rounded-lg overflow-hidden">
                <div
                  onClick={() => toggleParty(party.customer_id)}
                  className="flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 cursor-pointer transition"
                >
                  <div className="flex items-center gap-3">
                    {party.expanded ? (
                      <ChevronDown className="w-5 h-5 text-slate-600" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-600" />
                    )}
                    <Users className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="font-semibold text-slate-800">{party.customer_name}</h3>
                      <p className="text-xs text-slate-500">{party.brands.length} brands</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Quantity</p>
                      <p className="font-semibold text-slate-800">{party.total_quantity.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Amount</p>
                      <p className="font-semibold text-slate-800">
                        ₹{party.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                </div>

                {party.expanded && (
                  <div className="bg-white p-4 space-y-2">
                    {party.brands.map((brand) => (
                      <div key={brand.brand_id} className="border border-slate-200 rounded-lg overflow-hidden ml-8">
                        <div
                          onClick={() => toggleBrand(party.customer_id, brand.brand_id)}
                          className="flex items-center justify-between p-3 bg-blue-50 hover:bg-blue-100 cursor-pointer transition"
                        >
                          <div className="flex items-center gap-3">
                            {brand.expanded ? (
                              <ChevronDown className="w-4 h-4 text-slate-600" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-600" />
                            )}
                            <Award className="w-4 h-4 text-blue-600" />
                            <div>
                              <h4 className="font-medium text-slate-700">{brand.brand_name}</h4>
                              <p className="text-xs text-slate-500">{brand.products.length} products</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <p className="text-xs text-slate-600">Quantity</p>
                              <p className="font-medium text-slate-700">{brand.total_quantity.toLocaleString()}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-slate-600">Amount</p>
                              <p className="font-medium text-slate-700">
                                ₹{brand.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                          </div>
                        </div>

                        {brand.expanded && (
                          <div className="bg-white p-3 space-y-2">
                            {brand.products.map((product) => (
                              <div key={product.product_id} className="border border-slate-200 rounded-lg overflow-hidden ml-8">
                                <div
                                  onClick={() => toggleProduct(party.customer_id, brand.brand_id, product.product_id)}
                                  className="flex items-center justify-between p-3 bg-green-50 hover:bg-green-100 cursor-pointer transition"
                                >
                                  <div className="flex items-center gap-3">
                                    {product.expanded ? (
                                      <ChevronDown className="w-4 h-4 text-slate-600" />
                                    ) : (
                                      <ChevronRight className="w-4 h-4 text-slate-600" />
                                    )}
                                    <Package className="w-4 h-4 text-green-600" />
                                    <div>
                                      <h5 className="font-medium text-slate-700 text-sm">{product.product_name}</h5>
                                      <p className="text-xs text-slate-500">{product.months.length} months</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-6">
                                    <div className="text-right">
                                      <p className="text-xs text-slate-600">Quantity</p>
                                      <p className="font-medium text-slate-700 text-sm">{product.total_quantity.toLocaleString()}</p>
                                    </div>
                                    <div className="text-right">
                                      <p className="text-xs text-slate-600">Amount</p>
                                      <p className="font-medium text-slate-700 text-sm">
                                        ₹{product.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                {product.expanded && (
                                  <div className="bg-white p-3">
                                    <table className="w-full">
                                      <thead>
                                        <tr className="border-b border-slate-200">
                                          <th className="text-left py-2 px-3 text-xs font-semibold text-slate-700">Month</th>
                                          <th className="text-right py-2 px-3 text-xs font-semibold text-slate-700">Quantity</th>
                                          <th className="text-right py-2 px-3 text-xs font-semibold text-slate-700">Amount</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {product.months.map((month) => (
                                          <tr key={month.month} className="border-b border-slate-100">
                                            <td className="py-2 px-3 text-xs text-slate-700">
                                              {new Date(month.month + '-01').toLocaleDateString('en-IN', { year: 'numeric', month: 'short' })}
                                            </td>
                                            <td className="py-2 px-3 text-xs text-right text-slate-600">
                                              {month.quantity.toLocaleString()}
                                            </td>
                                            <td className="py-2 px-3 text-xs text-right text-slate-700 font-medium">
                                              ₹{month.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {displayedParties.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <p className="text-lg font-medium">
                  {customerSearch ? 'No customers match your search' : 'No party data found'}
                </p>
                <p className="text-sm mt-1">
                  {customerSearch ? 'Try a different search term' : 'Try adjusting your filters'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
