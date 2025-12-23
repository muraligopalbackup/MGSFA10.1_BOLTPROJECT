import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, Edit, X, Save, Trash2, Search, Gift, Download, FileText } from 'lucide-react';

interface Brand {
  id: string;
  brand_name: string;
}

interface Product {
  id: string;
  product_name: string;
  product_code: string;
  brand_id: string;
}

interface Scheme {
  id: string;
  brand_id: string;
  product_id?: string;
  product_code?: string;
  scheme_name: string;
  remarks: string;
  effective_date_from: string;
  effective_date_to?: string;
  is_active: boolean;
  created_at: string;
  brand_master_tbl?: {
    brand_name: string;
  };
  product_master_tbl?: {
    product_name: string;
  };
}

interface SchemeFormData {
  brand_id: string;
  product_id: string;
  product_code: string;
  scheme_name: string;
  remarks: string;
  effective_date_from: string;
  effective_date_to: string;
  is_active: boolean;
}

export default function SchemeManagement() {
  const { user } = useAuth();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [filteredSchemes, setFilteredSchemes] = useState<Scheme[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingScheme, setEditingScheme] = useState<Scheme | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBrand, setFilterBrand] = useState('');
  const [filterStatus, setFilterStatus] = useState('active');
  const [formData, setFormData] = useState<SchemeFormData>({
    brand_id: '',
    product_id: '',
    product_code: '',
    scheme_name: '',
    remarks: '',
    effective_date_from: '',
    effective_date_to: '',
    is_active: true,
  });
  const [saving, setSaving] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [filteredBrands, setFilteredBrands] = useState<Brand[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterSchemes();
  }, [schemes, searchTerm, filterBrand, filterStatus]);

  useEffect(() => {
    if (brandSearch.length >= 2) {
      const filtered = brands.filter(b =>
        b.brand_name.toLowerCase().includes(brandSearch.toLowerCase())
      );
      setFilteredBrands(filtered.slice(0, 10));
    } else {
      setFilteredBrands([]);
    }
  }, [brandSearch, brands]);

  useEffect(() => {
    if (productSearch.length >= 2) {
      let filtered = products;

      if (selectedBrand) {
        filtered = filtered.filter(p => p.brand_id === selectedBrand.id);
      }

      filtered = filtered.filter(p =>
        p.product_name.toLowerCase().includes(productSearch.toLowerCase()) ||
        p.product_code.toLowerCase().includes(productSearch.toLowerCase())
      );

      setFilteredProducts(filtered.slice(0, 10));
    } else {
      setFilteredProducts([]);
    }
  }, [productSearch, products, selectedBrand]);

  const fetchData = async () => {
    try {
      const [schemesRes, brandsRes, productsRes] = await Promise.all([
        supabase
          .from('scheme_master_tbl')
          .select(`
            *,
            brand_master_tbl(brand_name),
            product_master_tbl(product_name)
          `)
          .order('created_at', { ascending: false })
          .limit(1000),
        supabase
          .from('brand_master_tbl')
          .select('id, brand_name')
          .eq('is_active', true)
          .order('brand_name'),
        supabase
          .from('product_master_tbl')
          .select('id, product_name, product_code, brand_id')
          .eq('is_active', true)
          .order('product_name')
      ]);

      if (schemesRes.error) throw schemesRes.error;
      if (brandsRes.error) throw brandsRes.error;
      if (productsRes.error) throw productsRes.error;

      setSchemes(schemesRes.data || []);
      setBrands(brandsRes.data || []);
      setProducts(productsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterSchemes = () => {
    let filtered = schemes;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.scheme_name.toLowerCase().includes(search) ||
          s.remarks.toLowerCase().includes(search) ||
          s.brand_master_tbl?.brand_name.toLowerCase().includes(search)
      );
    }

    if (filterBrand) {
      filtered = filtered.filter((s) => s.brand_id === filterBrand);
    }

    if (filterStatus === 'active') {
      filtered = filtered.filter((s) => s.is_active);
    } else if (filterStatus === 'inactive') {
      filtered = filtered.filter((s) => !s.is_active);
    }

    setFilteredSchemes(filtered);
  };

  const openModal = (scheme?: Scheme) => {
    if (scheme) {
      setEditingScheme(scheme);
      const brand = brands.find(b => b.id === scheme.brand_id);
      const product = products.find(p => p.id === scheme.product_id);

      setSelectedBrand(brand || null);
      setSelectedProduct(product || null);
      setBrandSearch(brand?.brand_name || '');
      setProductSearch(product ? `${product.product_code} - ${product.product_name}` : '');

      setFormData({
        brand_id: scheme.brand_id,
        product_id: scheme.product_id || '',
        product_code: scheme.product_code || '',
        scheme_name: scheme.scheme_name,
        remarks: scheme.remarks,
        effective_date_from: scheme.effective_date_from,
        effective_date_to: scheme.effective_date_to || '',
        is_active: scheme.is_active,
      });
    } else {
      setEditingScheme(null);
      setSelectedBrand(null);
      setSelectedProduct(null);
      setBrandSearch('');
      setProductSearch('');
      setFormData({
        brand_id: '',
        product_id: '',
        product_code: '',
        scheme_name: '',
        remarks: '',
        effective_date_from: '',
        effective_date_to: '',
        is_active: true,
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingScheme(null);
    setSelectedBrand(null);
    setSelectedProduct(null);
    setBrandSearch('');
    setProductSearch('');
    setFilteredBrands([]);
    setFilteredProducts([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.brand_id) {
      alert('Please select a brand');
      return;
    }

    if (!formData.scheme_name.trim()) {
      alert('Please enter a scheme name');
      return;
    }

    if (!formData.remarks.trim()) {
      alert('Please enter offer details');
      return;
    }

    if (!formData.effective_date_from) {
      alert('Please select an effective from date');
      return;
    }

    setSaving(true);

    try {
      const schemeData = {
        brand_id: formData.brand_id,
        product_id: formData.product_id || null,
        product_code: formData.product_code || null,
        scheme_name: formData.scheme_name,
        remarks: formData.remarks,
        effective_date_from: formData.effective_date_from,
        effective_date_to: formData.effective_date_to || null,
        is_active: formData.is_active,
        created_by: user?.id,
      };

      if (editingScheme) {
        const { error } = await supabase
          .from('scheme_master_tbl')
          .update(schemeData)
          .eq('id', editingScheme.id);

        if (error) throw error;
        alert('Scheme updated successfully');
      } else {
        const { error } = await supabase
          .from('scheme_master_tbl')
          .insert([schemeData]);

        if (error) throw error;
        alert('Scheme created successfully');
      }

      await fetchData();
      closeModal();
    } catch (error: any) {
      console.error('Error saving scheme:', error);
      alert(error.message || 'Error saving scheme. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this scheme?')) return;

    try {
      const { error } = await supabase
        .from('scheme_master_tbl')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchData();
    } catch (error) {
      console.error('Error deleting scheme:', error);
      alert('Error deleting scheme. Please try again.');
    }
  };

  const exportToCSV = () => {
    const headers = ['scheme_name', 'brand_name', 'product_name', 'product_code', 'remarks', 'effective_date_from', 'effective_date_to', 'is_active'];
    const csvRows = [headers.join(',')];

    filteredSchemes.forEach((scheme) => {
      const row = [
        `"${scheme.scheme_name}"`,
        `"${scheme.brand_master_tbl?.brand_name || ''}"`,
        `"${scheme.product_master_tbl?.product_name || ''}"`,
        scheme.product_code || '',
        `"${scheme.remarks}"`,
        scheme.effective_date_from,
        scheme.effective_date_to || '',
        scheme.is_active ? 'Active' : 'Inactive',
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scheme_master_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const exportToPDF = async () => {
    const { data: companyData } = await supabase
      .from('company_master_tbl')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const today = new Date().toLocaleDateString();
    const rows = filteredSchemes.map((scheme, idx) => `
      <tr>
        <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${idx + 1}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${scheme.scheme_name}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${scheme.brand_master_tbl?.brand_name || ''}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${scheme.product_master_tbl?.product_name || '-'}</td>
        <td style="padding: 8px; border: 1px solid #ddd; font-size: 11px;">${scheme.remarks}</td>
        <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${new Date(scheme.effective_date_from).toLocaleDateString()}</td>
        <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${scheme.effective_date_to ? new Date(scheme.effective_date_to).toLocaleDateString() : '-'}</td>
        <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">
          <span style="background: ${isSchemeActive(scheme) ? '#dcfce7' : '#f3f4f6'}; color: ${isSchemeActive(scheme) ? '#166534' : '#4b5563'}; padding: 2px 8px; border-radius: 4px; font-size: 11px;">
            ${isSchemeActive(scheme) ? 'Active' : 'Inactive'}
          </span>
        </td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Scheme Master Report</title>
        <style>
          @page { size: A4 landscape; margin: 15mm; }
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 15px; margin-bottom: 20px; }
          .company-name { font-size: 22px; font-weight: bold; margin-bottom: 5px; }
          .company-details { font-size: 11px; color: #666; margin-bottom: 3px; }
          .report-title { font-size: 18px; font-weight: bold; margin-top: 10px; margin-bottom: 5px; }
          .report-date { font-size: 11px; color: #666; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
          th { background-color: #f3f4f6; padding: 10px; border: 1px solid #ddd; font-weight: 600; text-align: left; }
          .footer { margin-top: 20px; text-align: center; font-size: 10px; color: #666; border-top: 1px solid #ddd; padding-top: 10px; }
          .no-print { margin-top: 20px; text-align: center; }
          .no-print button { padding: 10px 20px; font-size: 14px; cursor: pointer; margin: 0 5px; }
          @media print {
            .no-print { display: none !important; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="company-name">${companyData?.company_name || 'Company Name'}</div>
          <div class="company-details">${companyData?.address_line1 || ''}</div>
          ${companyData?.address_line2 ? `<div class="company-details">${companyData.address_line2}</div>` : ''}
          <div class="company-details">${companyData?.city || ''}, ${companyData?.state || ''} - ${companyData?.pincode || ''}</div>
          <div class="company-details">Phone: ${companyData?.phone_no || ''} ${companyData?.gst_no ? `| GST: ${companyData.gst_no}` : ''}</div>
          <div class="report-title">Scheme Master Report</div>
          <div class="report-date">Generated on: ${today}</div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="text-align: center; width: 40px;">#</th>
              <th style="width: 150px;">Scheme Name</th>
              <th style="width: 120px;">Brand</th>
              <th style="width: 120px;">Product</th>
              <th>Offer Details</th>
              <th style="text-align: center; width: 90px;">Valid From</th>
              <th style="text-align: center; width: 90px;">Valid To</th>
              <th style="text-align: center; width: 70px;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>

        <div class="footer">
          <p>Total Schemes: ${filteredSchemes.length} | This is a computer-generated report</p>
        </div>

        <div class="no-print">
          <button onclick="window.print()">Print / Save as PDF</button>
          <button onclick="window.close()">Close</button>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 500);
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  };

  const isSchemeActive = (scheme: Scheme) => {
    if (!scheme.is_active) return false;
    const today = new Date();
    const fromDate = new Date(scheme.effective_date_from);
    const toDate = scheme.effective_date_to ? new Date(scheme.effective_date_to) : null;

    if (today < fromDate) return false;
    if (toDate && today > toDate) return false;
    return true;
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
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Scheme Management</h1>
        <p className="text-slate-600">Manage promotional schemes and offers</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
        <div className="p-4 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search schemes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={filterBrand}
                onChange={(e) => setFilterBrand(e.target.value)}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Brands</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.brand_name}
                  </option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                title="Export to CSV"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">CSV</span>
              </button>
              <button
                onClick={exportToPDF}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                title="Export to PDF"
              >
                <FileText className="w-4 h-4" />
                <span className="hidden sm:inline">PDF</span>
              </button>
              <button
                onClick={() => openModal()}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add Scheme</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-4">
          <div className="text-sm text-slate-600 mb-4">
            Showing {filteredSchemes.length} of {schemes.length} schemes
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Scheme Name</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Brand</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Product</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Remarks</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Valid From</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Valid To</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSchemes.map((scheme) => (
                  <tr key={scheme.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-800">{scheme.scheme_name}</td>
                    <td className="py-3 px-4 text-sm text-slate-700">{scheme.brand_master_tbl?.brand_name}</td>
                    <td className="py-3 px-4 text-sm text-slate-600">
                      {scheme.product_master_tbl?.product_name || scheme.product_code || '-'}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-600 max-w-xs truncate">{scheme.remarks}</td>
                    <td className="py-3 px-4 text-sm text-slate-600">
                      {new Date(scheme.effective_date_from).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-600">
                      {scheme.effective_date_to ? new Date(scheme.effective_date_to).toLocaleDateString() : '-'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          isSchemeActive(scheme)
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {isSchemeActive(scheme) ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openModal(scheme)}
                          className="p-1 hover:bg-blue-50 text-blue-600 rounded transition"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(scheme.id)}
                          className="p-1 hover:bg-red-50 text-red-600 rounded transition"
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

            {filteredSchemes.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <Gift className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p className="text-lg font-medium">No schemes found</p>
                <p className="text-sm mt-1">Try adjusting your search or filters</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-xl font-semibold text-slate-800">
                {editingScheme ? 'Edit Scheme' : 'Add New Scheme'}
              </h3>
              <button onClick={closeModal} className="p-2 hover:bg-slate-100 rounded-lg transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Scheme Name *
                  </label>
                  <input
                    type="text"
                    value={formData.scheme_name}
                    onChange={(e) => setFormData({ ...formData, scheme_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Brand *
                  </label>
                  {!selectedBrand ? (
                    <div className="relative">
                      <input
                        type="text"
                        value={brandSearch}
                        onChange={(e) => {
                          setBrandSearch(e.target.value);
                          if (formData.brand_id) {
                            setFormData({ ...formData, brand_id: '' });
                          }
                        }}
                        placeholder="Type to search brand..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      {filteredBrands.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                          {filteredBrands.map(brand => (
                            <button
                              key={brand.id}
                              type="button"
                              onClick={() => {
                                setSelectedBrand(brand);
                                setBrandSearch(brand.brand_name);
                                setFormData({ ...formData, brand_id: brand.id, product_id: '', product_code: '' });
                                setFilteredBrands([]);
                                setSelectedProduct(null);
                                setProductSearch('');
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-blue-50 transition border-b border-slate-100 last:border-0"
                            >
                              <div className="font-medium text-slate-800">{brand.brand_name}</div>
                            </button>
                          ))}
                        </div>
                      )}
                      {brandSearch.length > 0 && filteredBrands.length === 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-xl p-3 text-sm text-slate-500">
                          No brands found. Try a different search term.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
                      <span className="text-sm font-medium text-blue-900">{selectedBrand.brand_name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBrand(null);
                          setBrandSearch('');
                          setFormData({ ...formData, brand_id: '', product_id: '', product_code: '' });
                          setSelectedProduct(null);
                          setProductSearch('');
                        }}
                        className="p-1 hover:bg-blue-100 rounded transition"
                      >
                        <X className="w-4 h-4 text-blue-700" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Product (Optional)
                  </label>
                  {selectedBrand && (
                    <p className="text-xs text-slate-500 mb-2">
                      Showing products for brand: <span className="font-semibold">{selectedBrand.brand_name}</span>
                    </p>
                  )}
                  {!selectedProduct ? (
                    <div className="relative">
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => {
                          setProductSearch(e.target.value);
                          if (formData.product_id) {
                            setFormData({ ...formData, product_id: '', product_code: '' });
                          }
                        }}
                        placeholder={selectedBrand ? "Type to search product by name or code..." : "Select a brand first to search products..."}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={!selectedBrand}
                      />
                      {filteredProducts.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                          {filteredProducts.map(product => (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => {
                                setSelectedProduct(product);
                                setProductSearch(`${product.product_code} - ${product.product_name}`);
                                setFormData({
                                  ...formData,
                                  product_id: product.id,
                                  product_code: product.product_code
                                });
                                setFilteredProducts([]);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-blue-50 transition border-b border-slate-100 last:border-0"
                            >
                              <div className="font-medium text-slate-800">
                                {product.product_code} - {product.product_name}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                      {productSearch.length > 0 && filteredProducts.length === 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-xl p-3 text-sm text-slate-500">
                          No products found. Try a different search term.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
                      <span className="text-sm font-medium text-blue-900">
                        {selectedProduct.product_code} - {selectedProduct.product_name}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(null);
                          setProductSearch('');
                          setFormData({ ...formData, product_id: '', product_code: '' });
                        }}
                        className="p-1 hover:bg-blue-100 rounded transition"
                      >
                        <X className="w-4 h-4 text-blue-700" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Remarks / Offer Details *
                  </label>
                  <textarea
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Effective Date From *
                    </label>
                    <input
                      type="date"
                      value={formData.effective_date_from}
                      onChange={(e) => setFormData({ ...formData, effective_date_from: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Effective Date To (Optional)
                    </label>
                    <input
                      type="date"
                      value={formData.effective_date_to}
                      onChange={(e) => setFormData({ ...formData, effective_date_to: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <label htmlFor="is_active" className="text-sm font-medium text-slate-700">
                    Active
                  </label>
                </div>
              </div>

              <div className="flex gap-3 mt-6 pt-6 border-t border-slate-200">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Scheme'}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
