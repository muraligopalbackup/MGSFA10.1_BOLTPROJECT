import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Search, Calendar, Filter, TrendingUp, ChevronDown, ChevronRight, Printer, FileSpreadsheet, FileText, X } from 'lucide-react';

interface CollectionHeader {
  id: string;
  collection_no: string;
  collection_date: string;
  customer_id: string;
  customer_name?: string;
  customer_code?: string;
  branch_name?: string;
  route_name?: string;
  field_staff_name?: string;
  amount: number;
  payment_mode: string;
  payment_reference?: string;
  cheque_no?: string;
  cheque_date?: string;
  bank_name?: string;
  collection_status: string;
  notes?: string;
  image_url?: string;
  created_at: string;
}

interface CollectionLine {
  id: string;
  invoice_no: string;
  invoice_date: string;
  invoice_amount: number;
  paid_amount: number;
  balance_amount: number;
}

interface Customer {
  id: string;
  customer_code: string;
  customer_name: string;
}

export default function CollectionReport() {
  const { user, isCustomer } = useAuth();
  const [collections, setCollections] = useState<CollectionHeader[]>([]);
  const [filteredCollections, setFilteredCollections] = useState<CollectionHeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [paymentModeFilter, setPaymentModeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [customerFilter, setCustomerFilter] = useState('all');

  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [expandedCollection, setExpandedCollection] = useState<string | null>(null);
  const [expandedCollectionDetails, setExpandedCollectionDetails] = useState<{ [key: string]: CollectionLine[] }>({});

  const [showPrintModal, setShowPrintModal] = useState(false);
  const [selectedCollectionToPrint, setSelectedCollectionToPrint] = useState<CollectionHeader | null>(null);

  useEffect(() => {
    fetchCustomers();
    fetchCollections();
  }, []);

  useEffect(() => {
    filterCollections();
  }, [collections, searchTerm, dateFrom, dateTo, paymentModeFilter, statusFilter, customerFilter]);

  const fetchCustomers = async () => {
    try {
      const { data } = await supabase
        .from('customer_master_tbl')
        .select('id, customer_code, customer_name')
        .eq('is_active', true)
        .order('customer_name');

      if (data) {
        setAllCustomers(data);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
    }
  };

  const fetchCollections = async () => {
    try {
      let query = supabase
        .from('collection_detail_tbl')
        .select(`
          id,
          collection_no,
          collection_date,
          customer_id,
          amount,
          payment_mode,
          payment_reference,
          cheque_no,
          cheque_date,
          bank_name,
          collection_status,
          notes,
          image_url,
          created_at,
          customer_master_tbl!collection_detail_tbl_customer_id_fkey (customer_name, customer_code),
          branch_master_tbl!collection_detail_tbl_branch_id_fkey (branch_name),
          route_master_tbl!collection_detail_tbl_route_id_fkey (route_name),
          user_master_tbl!collection_detail_tbl_field_staff_id_fkey (full_name)
        `);

      if (isCustomer() && user?.customer_id) {
        query = query.eq('customer_id', user.customer_id);
      }

      const { data, error } = await query.order('collection_date', { ascending: false });

      if (error) {
        console.error('Collections error:', error);
      }

      const formattedCollections = data?.map((collection: any) => ({
        id: collection.id,
        collection_no: collection.collection_no,
        collection_date: collection.collection_date,
        customer_id: collection.customer_id,
        customer_name: collection.customer_master_tbl?.customer_name || 'Unknown',
        customer_code: collection.customer_master_tbl?.customer_code || '',
        branch_name: collection.branch_master_tbl?.branch_name || '-',
        route_name: collection.route_master_tbl?.route_name || '-',
        field_staff_name: collection.user_master_tbl?.full_name || '-',
        amount: collection.amount,
        payment_mode: collection.payment_mode,
        payment_reference: collection.payment_reference,
        cheque_no: collection.cheque_no,
        cheque_date: collection.cheque_date,
        bank_name: collection.bank_name,
        collection_status: collection.collection_status,
        notes: collection.notes,
        image_url: collection.image_url,
        created_at: collection.created_at,
      })) || [];

      setCollections(formattedCollections);
    } catch (error) {
      console.error('Error fetching collections:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterCollections = () => {
    let filtered = [...collections];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.collection_no.toLowerCase().includes(search) ||
          c.customer_name?.toLowerCase().includes(search) ||
          c.customer_code?.toLowerCase().includes(search)
      );
    }

    if (customerFilter !== 'all') {
      filtered = filtered.filter((c) => c.customer_id === customerFilter);
    }

    if (dateFrom) {
      filtered = filtered.filter((c) => c.collection_date >= dateFrom);
    }

    if (dateTo) {
      filtered = filtered.filter((c) => c.collection_date <= dateTo);
    }

    if (paymentModeFilter !== 'all') {
      filtered = filtered.filter((c) => c.payment_mode.toLowerCase() === paymentModeFilter.toLowerCase());
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((c) => c.collection_status === statusFilter);
    }

    setFilteredCollections(filtered);
  };

  const fetchCollectionDetails = async (collectionId: string) => {
    const { data } = await supabase
      .from('collection_detail_line_tbl')
      .select('*')
      .eq('collection_id', collectionId)
      .order('invoice_date');

    if (data) {
      return data.map((detail: any) => ({
        id: detail.id,
        invoice_no: detail.invoice_no,
        invoice_date: detail.invoice_date,
        invoice_amount: detail.invoice_amount,
        paid_amount: detail.paid_amount,
        balance_amount: detail.balance_amount,
      }));
    }
    return [];
  };

  const toggleCollectionExpand = async (collectionId: string) => {
    if (expandedCollection === collectionId) {
      setExpandedCollection(null);
    } else {
      setExpandedCollection(collectionId);
      if (!expandedCollectionDetails[collectionId]) {
        const details = await fetchCollectionDetails(collectionId);
        setExpandedCollectionDetails(prev => ({ ...prev, [collectionId]: details }));
      }
    }
  };

  const handlePrint = (collection: CollectionHeader) => {
    setSelectedCollectionToPrint(collection);
    setShowPrintModal(true);
  };

  const exportListToCSV = () => {
    const headers = ['Collection No', 'Date', 'Customer', 'Branch', 'Field Staff', 'Amount', 'Payment Mode', 'Status'];
    const rows = filteredCollections.map(c => [
      c.collection_no,
      new Date(c.collection_date).toLocaleDateString(),
      c.customer_name,
      c.branch_name,
      c.field_staff_name,
      c.amount.toFixed(2),
      c.payment_mode,
      c.collection_status,
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `collections_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportListToExcel = () => {
    const headers = ['Collection No', 'Date', 'Customer', 'Branch', 'Field Staff', 'Amount', 'Payment Mode', 'Status'];
    const rows = filteredCollections.map(c => [
      c.collection_no,
      new Date(c.collection_date).toLocaleDateString(),
      c.customer_name,
      c.branch_name,
      c.field_staff_name,
      c.amount.toFixed(2),
      c.payment_mode,
      c.collection_status,
    ]);

    let content = '<table border="1"><thead><tr>';
    content += headers.map(h => `<th>${h}</th>`).join('');
    content += '</tr></thead><tbody>';
    rows.forEach(row => {
      content += '<tr>';
      content += row.map(cell => `<td>${cell}</td>`).join('');
      content += '</tr>';
    });
    content += '</tbody></table>';

    const blob = new Blob([content], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `collections_${new Date().toISOString().split('T')[0]}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totals = {
    totalCollections: filteredCollections.length,
    totalAmount: filteredCollections.reduce((sum, c) => sum + c.amount, 0),
    cashAmount: filteredCollections.filter(c => c.payment_mode.toLowerCase() === 'cash').reduce((sum, c) => sum + c.amount, 0),
    chequeAmount: filteredCollections.filter(c => c.payment_mode.toLowerCase() === 'cheque').reduce((sum, c) => sum + c.amount, 0),
    upiAmount: filteredCollections.filter(c => ['upi', 'neft'].includes(c.payment_mode.toLowerCase())).reduce((sum, c) => sum + c.amount, 0),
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
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Collection Entry Report</h1>
          <p className="text-slate-600">Track and analyze payment collections</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
          <button
            onClick={exportListToExcel}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel
          </button>
          <button
            onClick={exportListToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <FileText className="w-4 h-4" />
            CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-blue-100 text-sm">Total Collections</p>
            <TrendingUp className="w-5 h-5 text-blue-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalCollections}</p>
          <p className="text-blue-100 text-sm mt-1">collections received</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-emerald-100 text-sm">Total Amount</p>
            <TrendingUp className="w-5 h-5 text-emerald-200" />
          </div>
          <p className="text-3xl font-bold">₹{totals.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-green-100 text-sm">Cash</p>
          </div>
          <p className="text-3xl font-bold">₹{totals.cashAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-orange-100 text-sm">Cheque</p>
          </div>
          <p className="text-3xl font-bold">₹{totals.chequeAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-purple-100 text-sm">UPI/NEFT</p>
          </div>
          <p className="text-3xl font-bold">₹{totals.upiAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6 print:shadow-none">
        <div className="p-4 border-b border-slate-200 print:hidden">
          <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search collections..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <select
                value={customerFilter}
                onChange={(e) => setCustomerFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Customers</option>
                {allCustomers.map(customer => (
                  <option key={customer.id} value={customer.id}>{customer.customer_name}</option>
                ))}
              </select>
            </div>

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

            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <select
                value={paymentModeFilter}
                onChange={(e) => setPaymentModeFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Payment Modes</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
                <option value="upi">UPI</option>
                <option value="neft">NEFT</option>
              </select>
            </div>

            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Collection No</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Customer</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Field Staff</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Amount</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Payment Mode</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700 print:hidden">Actions</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700 print:hidden">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredCollections.map((collection) => (
                  <React.Fragment key={collection.id}>
                    <tr className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4 text-sm font-mono text-slate-700">
                        {collection.collection_no}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-600">
                        {new Date(collection.collection_date).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-600">
                        <div>
                          <div className="font-medium">{collection.customer_name}</div>
                          <div className="text-xs text-slate-500">{collection.customer_code}</div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-600">{collection.field_staff_name}</td>
                      <td className="py-3 px-4 text-sm text-right font-medium text-slate-700">
                        ₹{collection.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-600">
                        <div className="capitalize">{collection.payment_mode}</div>
                        {collection.payment_reference && (
                          <div className="text-xs text-slate-500">{collection.payment_reference}</div>
                        )}
                        {collection.cheque_no && (
                          <div className="text-xs text-slate-500">Ch: {collection.cheque_no}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                            collection.collection_status === 'verified'
                              ? 'bg-green-100 text-green-700'
                              : collection.collection_status === 'pending'
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {collection.collection_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center print:hidden">
                        <button
                          onClick={() => handlePrint(collection)}
                          className="p-1 hover:bg-green-50 text-green-600 rounded transition"
                          title="Print"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center print:hidden">
                        <button
                          onClick={() => toggleCollectionExpand(collection.id)}
                          className="p-1 hover:bg-blue-50 text-blue-600 rounded transition"
                        >
                          {expandedCollection === collection.id ? (
                            <ChevronDown className="w-5 h-5" />
                          ) : (
                            <ChevronRight className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                    </tr>
                    {expandedCollection === collection.id && expandedCollectionDetails[collection.id] && (
                      <tr className="print:hidden">
                        <td colSpan={9} className="bg-slate-50 p-4">
                          <div className="bg-white rounded-lg border border-slate-200 p-4">
                            <h4 className="text-sm font-semibold text-slate-800 mb-3">Invoice Details</h4>
                            {collection.notes && (
                              <div className="mb-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
                                <p className="text-xs font-semibold text-slate-700">Notes:</p>
                                <p className="text-xs text-slate-600">{collection.notes}</p>
                              </div>
                            )}
                            <table className="w-full">
                              <thead>
                                <tr className="border-b border-slate-200">
                                  <th className="text-left py-2 px-2 text-xs font-semibold text-slate-700">Invoice No</th>
                                  <th className="text-left py-2 px-2 text-xs font-semibold text-slate-700">Date</th>
                                  <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Invoice Amt</th>
                                  <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Paid Amt</th>
                                  <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Balance</th>
                                </tr>
                              </thead>
                              <tbody>
                                {expandedCollectionDetails[collection.id].map((detail, idx) => (
                                  <tr key={idx} className="border-b border-slate-100">
                                    <td className="py-2 px-2 text-xs text-slate-600">{detail.invoice_no}</td>
                                    <td className="py-2 px-2 text-xs text-slate-600">{new Date(detail.invoice_date).toLocaleDateString()}</td>
                                    <td className="py-2 px-2 text-xs text-right text-slate-600">₹{detail.invoice_amount.toFixed(2)}</td>
                                    <td className="py-2 px-2 text-xs text-right text-slate-600">₹{detail.paid_amount.toFixed(2)}</td>
                                    <td className="py-2 px-2 text-xs text-right font-medium text-slate-700">₹{detail.balance_amount.toFixed(2)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>

            {filteredCollections.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <p className="text-lg font-medium">No collections found</p>
                <p className="text-sm mt-1">Try adjusting your filters</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showPrintModal && selectedCollectionToPrint && (
        <CollectionPrintModal
          collection={selectedCollectionToPrint}
          onClose={() => {
            setShowPrintModal(false);
            setSelectedCollectionToPrint(null);
          }}
        />
      )}
    </div>
  );
}

interface CollectionPrintModalProps {
  collection: CollectionHeader;
  onClose: () => void;
}

function CollectionPrintModal({ collection, onClose }: CollectionPrintModalProps) {
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<CollectionLine[]>([]);
  const [company, setCompany] = useState<any>(null);
  const [branch, setBranch] = useState<any>(null);
  const [customer, setCustomer] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [companyData, customerData, detailsData] = await Promise.all([
      supabase.from('company_master_tbl').select('*').eq('is_active', true).maybeSingle(),
      supabase.from('customer_master_tbl').select('*').eq('id', collection.customer_id).maybeSingle(),
      supabase.from('collection_detail_line_tbl').select('*').eq('collection_id', collection.id).order('invoice_date')
    ]);

    setCompany(companyData.data);
    setCustomer(customerData.data);

    if (detailsData.data) {
      setDetails(detailsData.data.map((d: any) => ({
        id: d.id,
        invoice_no: d.invoice_no,
        invoice_date: d.invoice_date,
        invoice_amount: d.invoice_amount,
        paid_amount: d.paid_amount,
        balance_amount: d.balance_amount,
      })));
    }

    if (collection.branch_name && collection.branch_name !== '-') {
      const { data } = await supabase
        .from('branch_master_tbl')
        .select('*')
        .eq('branch_name', collection.branch_name)
        .eq('is_active', true)
        .maybeSingle();
      setBranch(data);
    }

    setLoading(false);
  };

  const exportToCSV = () => {
    const headers = ['Invoice No', 'Date', 'Invoice Amt', 'Paid Amt', 'Balance'];
    const rows = details.map(d => [d.invoice_no, new Date(d.invoice_date).toLocaleDateString(), d.invoice_amount.toFixed(2), d.paid_amount.toFixed(2), d.balance_amount.toFixed(2)]);
    const content = [[`Collection: ${collection.collection_no}`], [`Customer: ${customer?.customer_name}`], [`Date: ${new Date(collection.collection_date).toLocaleDateString()}`], [`Amount: ${collection.amount.toFixed(2)}`], [], headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${collection.collection_no}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportToExcel = () => {
    let content = `<h2>Collection: ${collection.collection_no}</h2><p>Customer: ${customer?.customer_name}</p><p>Date: ${new Date(collection.collection_date).toLocaleDateString()}</p><p>Amount: ₹${collection.amount.toFixed(2)}</p><table border="1"><tr><th>Invoice No</th><th>Date</th><th>Invoice Amt</th><th>Paid Amt</th><th>Balance</th></tr>`;
    details.forEach(d => {
      content += `<tr><td>${d.invoice_no}</td><td>${new Date(d.invoice_date).toLocaleDateString()}</td><td>${d.invoice_amount.toFixed(2)}</td><td>${d.paid_amount.toFixed(2)}</td><td>${d.balance_amount.toFixed(2)}</td></tr>`;
    });
    content += `</table>`;
    const blob = new Blob([content], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${collection.collection_no}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 print:bg-white print:relative print:p-0 print:items-start print:block">
        <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto print:shadow-none print:max-w-none print:max-h-none print:rounded-none">
          <div className="border-b px-6 py-4 flex items-center justify-between print:hidden">
            <h3 className="text-xl font-semibold">Collection Receipt</h3>
            <div className="flex gap-2">
              <button onClick={() => window.print()} className="flex items-center gap-2 px-3 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700">
                <Printer className="w-4 h-4" />
                Print
              </button>
              <button onClick={exportToExcel} className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                <FileSpreadsheet className="w-4 h-4" />
                Excel
              </button>
              <button onClick={exportToCSV} className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                <FileText className="w-4 h-4" />
                CSV
              </button>
              <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 print:p-0">
            <div className="flex gap-4 border-b-2 border-black pb-3 mb-3">
              <div className="w-1/4 border-r border-black pr-3">
                {branch ? (
                  <div className="text-sm">
                    <h3 className="font-bold mb-1">BRANCH</h3>
                    <p className="font-bold">{branch.branch_name}</p>
                    <p>{branch.address_line1}</p>
                    <p>{branch.city}, {branch.state}</p>
                    <p>Ph: {branch.phone_no}</p>
                    {branch.gst_no && <p>GST: {branch.gst_no}</p>}
                  </div>
                ) : company ? (
                  <div className="text-sm">
                    <h3 className="font-bold mb-1">COMPANY</h3>
                    <p className="font-bold">{company.company_name}</p>
                    <p>{company.address_line1}</p>
                    <p>{company.city}, {company.state}</p>
                    <p>Ph: {company.phone_no}</p>
                    {company.gst_no && <p>GST: {company.gst_no}</p>}
                  </div>
                ) : null}
              </div>
              <div className="w-3/4">
                <div className="text-center mb-2">
                  <h2 className="text-2xl font-bold">COLLECTION RECEIPT</h2>
                  <div className="text-sm mt-1">
                    <span className="font-semibold">Collection: {collection.collection_no}</span>
                    <span className="mx-2">|</span>
                    <span>Date: {new Date(collection.collection_date).toLocaleDateString()}</span>
                    <span className="mx-2">|</span>
                    <span>By: {collection.field_staff_name}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                  <div><span className="font-medium">Customer:</span> <span className="font-semibold">{customer?.customer_name}</span></div>
                  <div><span className="font-medium">Code:</span> <span className="font-semibold">{customer?.customer_code}</span></div>
                  <div className="col-span-2"><span className="font-medium">Address:</span> {customer?.address_line1}, {customer?.city}</div>
                  <div><span className="font-medium">Phone:</span> {customer?.mobile_no}</div>
                  <div><span className="font-medium">Payment Mode:</span> <span className="capitalize">{collection.payment_mode}</span></div>
                  {collection.payment_reference && (
                    <div className="col-span-2"><span className="font-medium">Reference:</span> {collection.payment_reference}</div>
                  )}
                  {collection.cheque_no && (
                    <>
                      <div><span className="font-medium">Cheque No:</span> {collection.cheque_no}</div>
                      <div><span className="font-medium">Cheque Date:</span> {new Date(collection.cheque_date!).toLocaleDateString()}</div>
                      {collection.bank_name && <div className="col-span-2"><span className="font-medium">Bank:</span> {collection.bank_name}</div>}
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="mb-4">
              <div className="bg-blue-50 border-2 border-blue-600 rounded p-4 text-center">
                <p className="text-sm text-blue-600 font-medium">Amount Collected</p>
                <p className="text-3xl font-bold text-blue-700">₹{collection.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
              </div>
            </div>

            {collection.notes && (
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
                <p className="text-sm font-semibold text-slate-700">Notes / Remarks:</p>
                <p className="text-base text-slate-600 mt-1">{collection.notes}</p>
              </div>
            )}

            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="bg-gray-100 border-b-2 border-black">
                  <th className="text-left py-1 px-2">Invoice No</th>
                  <th className="text-left py-1 px-2">Invoice Date</th>
                  <th className="text-right py-1 px-2">Invoice Amount</th>
                  <th className="text-right py-1 px-2">Paid Amount</th>
                  <th className="text-right py-1 px-2">Balance</th>
                </tr>
              </thead>
              <tbody>
                {details.map(d => (
                  <tr key={d.id} className="border-b border-gray-300">
                    <td className="py-1 px-2 font-mono">{d.invoice_no}</td>
                    <td className="py-1 px-2">{new Date(d.invoice_date).toLocaleDateString()}</td>
                    <td className="py-1 px-2 text-right">₹{d.invoice_amount.toFixed(2)}</td>
                    <td className="py-1 px-2 text-right font-semibold">₹{d.paid_amount.toFixed(2)}</td>
                    <td className="py-1 px-2 text-right">₹{d.balance_amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-black font-semibold">
                  <td colSpan={3} className="py-2 px-2 text-right">Total Paid:</td>
                  <td className="py-2 px-2 text-right text-blue-600">₹{details.reduce((sum, d) => sum + d.paid_amount, 0).toFixed(2)}</td>
                  <td className="py-2 px-2 text-right">₹{details.reduce((sum, d) => sum + d.balance_amount, 0).toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>

            {collection.image_url && (
              <div className="mb-4">
                <p className="text-sm font-semibold text-slate-700 mb-2">Payment Proof:</p>
                <img src={collection.image_url} alt="Payment proof" className="max-w-md mx-auto border rounded" />
              </div>
            )}

            <div className="mt-6 pt-3 border-t-2 border-black">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-sm text-slate-600">Collected By:</p>
                  <p className="text-base font-semibold mt-4 border-t border-slate-400 pt-1">{collection.field_staff_name}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Customer Signature:</p>
                  <div className="w-48 mt-4 border-t border-slate-400 pt-1"></div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-300 text-center">
              <p className="text-sm">This is a computer-generated receipt</p>
              <p className="text-base font-medium mt-1">MG-SalesForce</p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }

          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          html, body {
            height: auto !important;
            min-height: 0 !important;
          }

          body * {
            visibility: hidden;
          }

          .print\\:bg-white, .print\\:bg-white * {
            visibility: visible;
          }

          .print\\:hidden {
            display: none !important;
          }

          .print\\:bg-white {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }

          .print\\:p-0 {
            padding: 0 !important;
            margin: 0 !important;
          }

          .max-w-4xl {
            max-width: 100% !important;
          }

          .rounded-xl, .shadow-xl {
            border-radius: 0 !important;
            box-shadow: none !important;
          }

          h2 {
            font-size: 16px !important;
            font-weight: bold !important;
            margin: 0 0 3px 0 !important;
          }

          h3 {
            font-size: 13px !important;
            font-weight: bold !important;
            margin: 0 0 2px 0 !important;
          }

          .text-xl {
            font-size: 16px !important;
          }

          .text-3xl {
            font-size: 20px !important;
          }

          .text-xs {
            font-size: 11px !important;
            line-height: 1.3 !important;
          }

          .text-sm {
            font-size: 12px !important;
          }

          .flex.gap-4 {
            gap: 10px !important;
          }

          .border-b-2 {
            border-bottom: 2px solid #000 !important;
          }

          .pb-3 {
            padding-bottom: 8px !important;
          }

          .mb-3 {
            margin-bottom: 8px !important;
          }

          .mb-4 {
            margin-bottom: 10px !important;
          }

          .mt-4 {
            margin-top: 8px !important;
          }

          .mt-6 {
            margin-top: 10px !important;
          }

          .pt-3 {
            padding-top: 8px !important;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px !important;
            margin: 8px 0 !important;
          }

          table th {
            background-color: #f3f4f6 !important;
            padding: 4px 6px !important;
            font-size: 12px !important;
            font-weight: 600 !important;
            border-bottom: 2px solid #000 !important;
          }

          table td {
            padding: 3px 6px !important;
            font-size: 12px !important;
            border-bottom: 1px solid #e5e7eb !important;
          }

          tfoot td {
            font-weight: 600 !important;
            padding: 6px !important;
            border-top: 2px solid #000 !important;
          }

          .grid {
            gap: 3px !important;
          }

          .gap-x-3 {
            column-gap: 6px !important;
          }

          .gap-y-1 {
            row-gap: 2px !important;
          }

          .border-2 {
            border: 2px solid #000 !important;
          }

          .rounded {
            border-radius: 4px !important;
          }

          .p-2 {
            padding: 6px !important;
          }

          .p-3 {
            padding: 8px !important;
          }

          .p-4 {
            padding: 10px !important;
          }

          .py-1 {
            padding-top: 2px !important;
            padding-bottom: 2px !important;
          }

          .py-2 {
            padding-top: 4px !important;
            padding-bottom: 4px !important;
          }

          .border-t-2 {
            border-top: 2px solid #000 !important;
          }

          .w-1\\/4 {
            width: 22% !important;
          }

          .w-3\\/4 {
            width: 78% !important;
          }

          .pr-3 {
            padding-right: 10px !important;
          }

          .bg-blue-50 {
            background-color: #eff6ff !important;
          }

          .bg-yellow-50 {
            background-color: #fefce8 !important;
          }

          .border-blue-600 {
            border-color: #2563eb !important;
          }

          .border-yellow-200 {
            border-color: #fde68a !important;
          }

          .text-blue-600 {
            color: #2563eb !important;
          }

          .text-blue-700 {
            color: #1d4ed8 !important;
          }

          .text-slate-600 {
            color: #475569 !important;
          }

          .text-slate-700 {
            color: #334155 !important;
          }

          .italic {
            font-style: italic !important;
          }

          .font-mono {
            font-family: 'Courier New', monospace !important;
          }

          img {
            max-height: 100px !important;
            max-width: 100% !important;
            page-break-before: avoid;
          }

          .w-48 {
            width: 150px !important;
          }

          .border-t {
            border-top: 1px solid #cbd5e1 !important;
          }

          .border-slate-400 {
            border-color: #94a3b8 !important;
          }

          .border-slate-300 {
            border-color: #cbd5e1 !important;
          }

          .pt-1 {
            padding-top: 2px !important;
          }

          .mt-1 {
            margin-top: 2px !important;
          }
        }
      `}</style>
    </>
  );
}
