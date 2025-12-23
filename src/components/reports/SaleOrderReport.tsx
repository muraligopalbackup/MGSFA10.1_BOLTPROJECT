import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Search, Edit, Printer, Trash2, X, Save, Calendar, Filter, TrendingUp, ChevronDown, ChevronRight, Download, FileSpreadsheet, FileText } from 'lucide-react';

interface OrderHeader {
  id: string;
  order_no: string;
  order_date: string;
  customer_id: string;
  customer_name?: string;
  branch_name?: string;
  route_name?: string;
  payment_terms: string;
  total_amount: number;
  discount_amount: number;
  tax_amount: number;
  net_amount: number;
  order_status: string;
  created_at: string;
  edited_at?: string;
  edited_by?: string;
  order_type?: 'regular' | 'quick';
}

interface OrderDetail {
  id: string;
  line_no: number;
  product_id: string;
  product_code: string;
  product_name: string;
  brand_name: string;
  quantity: number;
  unit_price: number;
  discount_percentage: number;
  discount_amount: number;
  tax_percentage: number;
  tax_amount: number;
  line_total: number;
  notes: string;
}

interface Customer {
  id: string;
  customer_code: string;
  customer_name: string;
}

export default function SaleOrderReport() {
  const { user, isCustomer } = useAuth();
  const [orders, setOrders] = useState<OrderHeader[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<OrderHeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [customerFilter, setCustomerFilter] = useState('all');

  const [editingOrder, setEditingOrder] = useState<OrderHeader | null>(null);
  const [orderDetails, setOrderDetails] = useState<OrderDetail[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [selectedOrderToPrint, setSelectedOrderToPrint] = useState<OrderHeader | null>(null);

  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);

  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [expandedOrderDetails, setExpandedOrderDetails] = useState<{ [key: string]: OrderDetail[] }>({});

  useEffect(() => {
    fetchCustomers();
    fetchOrders();
  }, []);

  useEffect(() => {
    filterOrders();
  }, [orders, searchTerm, dateFrom, dateTo, statusFilter, customerFilter]);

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

  const fetchOrders = async () => {
    try {
      let regularQuery = supabase
        .from('sale_order_header_tbl')
        .select(`
          id,
          order_no,
          order_date,
          customer_id,
          payment_terms,
          total_amount,
          discount_amount,
          tax_amount,
          net_amount,
          order_status,
          branch_id,
          route_id,
          created_at,
          edited_at,
          customer_master_tbl!sale_order_header_tbl_customer_id_fkey (customer_name),
          branch_master_tbl!sale_order_header_tbl_branch_id_fkey (branch_name),
          route_master_tbl!sale_order_header_tbl_route_id_fkey (route_name)
        `);

      let quickQuery = supabase
        .from('quick_order_tbl')
        .select(`
          id,
          order_no,
          order_date,
          customer_id,
          payment_terms,
          order_status,
          branch_id,
          route_id,
          created_at,
          customer_master_tbl!quick_order_tbl_customer_id_fkey (customer_name),
          branch_master_tbl!quick_order_tbl_branch_id_fkey (branch_name),
          route_master_tbl!quick_order_tbl_route_id_fkey (route_name)
        `)
        .eq('is_active', true);

      if (isCustomer() && user?.customer_id) {
        regularQuery = regularQuery.eq('customer_id', user.customer_id);
        quickQuery = quickQuery.eq('customer_id', user.customer_id);
      }

      const [regularResult, quickResult] = await Promise.all([
        regularQuery.order('order_date', { ascending: false }),
        quickQuery.order('order_date', { ascending: false })
      ]);

      if (regularResult.error) {
        console.error('Regular orders error:', regularResult.error);
      }

      if (quickResult.error) {
        console.error('Quick orders error:', quickResult.error);
      }

      const formattedRegularOrders = regularResult.data?.map((order: any) => ({
        id: order.id,
        order_no: order.order_no,
        order_date: order.order_date,
        customer_id: order.customer_id,
        customer_name: order.customer_master_tbl?.customer_name || 'Unknown',
        branch_name: order.branch_master_tbl?.branch_name || '-',
        route_name: order.route_master_tbl?.route_name || '-',
        payment_terms: order.payment_terms || '-',
        total_amount: order.total_amount || 0,
        discount_amount: order.discount_amount || 0,
        tax_amount: order.tax_amount || 0,
        net_amount: order.net_amount || 0,
        order_status: order.order_status,
        created_at: order.created_at,
        edited_at: order.edited_at,
        order_type: 'regular' as const,
      })) || [];

      const formattedQuickOrders = quickResult.data?.map((order: any) => ({
        id: order.id,
        order_no: order.order_no,
        order_date: order.order_date,
        customer_id: order.customer_id,
        customer_name: order.customer_master_tbl?.customer_name || 'Unknown',
        branch_name: order.branch_master_tbl?.branch_name || '-',
        route_name: order.route_master_tbl?.route_name || '-',
        payment_terms: order.payment_terms || '-',
        total_amount: 0,
        discount_amount: 0,
        tax_amount: 0,
        net_amount: 0,
        order_status: order.order_status,
        created_at: order.created_at,
        order_type: 'quick' as const,
      })) || [];

      const allOrders = [...formattedRegularOrders, ...formattedQuickOrders].sort((a, b) => {
        return new Date(b.order_date).getTime() - new Date(a.order_date).getTime();
      });

      setOrders(allOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterOrders = () => {
    let filtered = [...orders];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (o) =>
          o.order_no.toLowerCase().includes(search) ||
          o.customer_name?.toLowerCase().includes(search) ||
          o.branch_name?.toLowerCase().includes(search)
      );
    }

    if (customerFilter !== 'all') {
      filtered = filtered.filter((o) => o.customer_id === customerFilter);
    }

    if (dateFrom) {
      filtered = filtered.filter((o) => o.order_date >= dateFrom);
    }

    if (dateTo) {
      filtered = filtered.filter((o) => o.order_date <= dateTo);
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((o) => o.order_status === statusFilter);
    }

    setFilteredOrders(filtered);
  };

  const fetchOrderDetails = async (orderId: string) => {
    const { data } = await supabase
      .from('sale_order_detail_tbl')
      .select(`
        id,
        line_no,
        product_id,
        quantity,
        unit_price,
        discount_percentage,
        discount_amount,
        tax_percentage,
        tax_amount,
        line_total,
        notes,
        product_master_tbl!sale_order_detail_tbl_product_id_fkey (product_code, product_name),
        brand_master_tbl!sale_order_detail_tbl_brand_id_fkey (brand_name)
      `)
      .eq('order_id', orderId)
      .order('line_no');

    if (data) {
      return data.map((detail: any) => ({
        id: detail.id,
        line_no: detail.line_no,
        product_id: detail.product_id,
        product_code: detail.product_master_tbl?.product_code || '',
        product_name: detail.product_master_tbl?.product_name || '',
        brand_name: detail.brand_master_tbl?.brand_name || '',
        quantity: detail.quantity,
        unit_price: detail.unit_price,
        discount_percentage: detail.discount_percentage,
        discount_amount: detail.discount_amount,
        tax_percentage: detail.tax_percentage,
        tax_amount: detail.tax_amount,
        line_total: detail.line_total,
        notes: detail.notes || '',
      }));
    }
    return [];
  };

  const handleEdit = async (order: OrderHeader) => {
    setEditingOrder(order);
    const details = await fetchOrderDetails(order.id);
    setOrderDetails(details);

    const { data: customerData } = await supabase
      .from('customer_master_tbl')
      .select('id, customer_code, customer_name')
      .eq('id', order.customer_id)
      .maybeSingle();

    if (customerData) {
      setSelectedCustomer(customerData);
    }

    setShowEditModal(true);
  };

  const handlePrint = (order: OrderHeader) => {
    setSelectedOrderToPrint(order);
    setShowPrintModal(true);
  };

  const handleDelete = async (orderId: string) => {
    if (!confirm('Are you sure you want to delete this order? This will also delete all order details.')) {
      return;
    }

    try {
      await supabase.from('sale_order_detail_tbl').delete().eq('order_id', orderId);
      await supabase.from('sale_order_header_tbl').delete().eq('id', orderId);

      alert('Order deleted successfully');
      await fetchOrders();
    } catch (error) {
      console.error('Error deleting order:', error);
      alert('Error deleting order. Please try again.');
    }
  };

  const updateOrderLine = (index: number, field: string, value: any) => {
    const updated = [...orderDetails];
    updated[index] = { ...updated[index], [field]: value };

    if (field === 'quantity' || field === 'unit_price' || field === 'discount_percentage') {
      const line = updated[index];
      const subtotal = line.quantity * line.unit_price;
      line.discount_amount = (subtotal * line.discount_percentage) / 100;
      const afterDiscount = subtotal - line.discount_amount;
      line.tax_amount = (afterDiscount * line.tax_percentage) / 100;
      line.line_total = afterDiscount + line.tax_amount;
    }

    setOrderDetails(updated);
  };

  const removeOrderLine = (index: number) => {
    setOrderDetails(orderDetails.filter((_, i) => i !== index));
  };

  const handleSaveEdit = async () => {
    if (!editingOrder || !selectedCustomer) {
      alert('Please select a customer');
      return;
    }

    setSaving(true);

    try {
      const totalAmount = orderDetails.reduce((sum, line) => sum + (line.quantity * line.unit_price), 0);
      const discountAmount = orderDetails.reduce((sum, line) => sum + line.discount_amount, 0);
      const taxAmount = orderDetails.reduce((sum, line) => sum + line.tax_amount, 0);
      const netAmount = totalAmount - discountAmount + taxAmount;

      await supabase
        .from('sale_order_header_tbl')
        .update({
          order_date: editingOrder.order_date,
          customer_id: selectedCustomer.id,
          payment_terms: editingOrder.payment_terms,
          order_status: editingOrder.order_status,
          total_amount: totalAmount,
          discount_amount: discountAmount,
          tax_amount: taxAmount,
          net_amount: netAmount,
          edited_at: new Date().toISOString(),
          edited_by: user?.id,
        })
        .eq('id', editingOrder.id);

      await supabase.from('sale_order_detail_tbl').delete().eq('order_id', editingOrder.id);

      const detailsToInsert = orderDetails.map((line, index) => ({
        order_id: editingOrder.id,
        line_no: index + 1,
        product_id: line.product_id,
        quantity: line.quantity,
        unit_price: line.unit_price,
        discount_percentage: line.discount_percentage,
        discount_amount: line.discount_amount,
        tax_percentage: line.tax_percentage,
        tax_amount: line.tax_amount,
        line_total: line.line_total,
      }));

      if (detailsToInsert.length > 0) {
        await supabase.from('sale_order_detail_tbl').insert(detailsToInsert);
      }

      alert('Order updated successfully');
      setShowEditModal(false);
      await fetchOrders();
    } catch (error) {
      console.error('Error updating order:', error);
      alert('Error updating order. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleOrderExpand = async (orderId: string, orderType: 'regular' | 'quick' | undefined) => {
    if (expandedOrder === orderId) {
      setExpandedOrder(null);
    } else {
      setExpandedOrder(orderId);
      if (!expandedOrderDetails[orderId] && orderType === 'regular') {
        const details = await fetchOrderDetails(orderId);
        setExpandedOrderDetails(prev => ({ ...prev, [orderId]: details }));
      }
    }
  };

  const exportListToCSV = () => {
    const headers = ['Order No', 'Date', 'Customer', 'Branch', 'Payment Terms', 'Total', 'Discount', 'Tax', 'Net Amount', 'Status', 'Type'];
    const rows = filteredOrders.map(order => [
      order.order_no,
      new Date(order.order_date).toLocaleDateString(),
      order.customer_name,
      order.branch_name,
      order.payment_terms,
      order.total_amount.toFixed(2),
      order.discount_amount.toFixed(2),
      order.tax_amount.toFixed(2),
      order.net_amount.toFixed(2),
      order.order_status,
      order.order_type || 'regular',
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportListToExcel = () => {
    const headers = ['Order No', 'Date', 'Customer', 'Branch', 'Payment Terms', 'Total', 'Discount', 'Tax', 'Net Amount', 'Status', 'Type'];
    const rows = filteredOrders.map(order => [
      order.order_no,
      new Date(order.order_date).toLocaleDateString(),
      order.customer_name,
      order.branch_name,
      order.payment_terms,
      order.total_amount.toFixed(2),
      order.discount_amount.toFixed(2),
      order.tax_amount.toFixed(2),
      order.net_amount.toFixed(2),
      order.order_status,
      order.order_type || 'regular',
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
    link.download = `orders_${new Date().toISOString().split('T')[0]}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totals = {
    totalOrders: filteredOrders.length,
    totalAmount: filteredOrders.reduce((sum, order) => sum + order.total_amount, 0),
    discountAmount: filteredOrders.reduce((sum, order) => sum + order.discount_amount, 0),
    taxAmount: filteredOrders.reduce((sum, order) => sum + order.tax_amount, 0),
    netAmount: filteredOrders.reduce((sum, order) => sum + order.net_amount, 0),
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
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Sale Order Report</h1>
          <p className="text-slate-600">Comprehensive order analytics with drill-down details</p>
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
            <p className="text-blue-100 text-sm">Total Orders</p>
            <TrendingUp className="w-5 h-5 text-blue-200" />
          </div>
          <p className="text-3xl font-bold">{totals.totalOrders}</p>
          <p className="text-blue-100 text-sm mt-1">orders processed</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-emerald-100 text-sm">Total Sales</p>
            <TrendingUp className="w-5 h-5 text-emerald-200" />
          </div>
          <p className="text-3xl font-bold">₹{totals.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-green-100 text-sm">Net Amount</p>
            <TrendingUp className="w-5 h-5 text-green-200" />
          </div>
          <p className="text-3xl font-bold">₹{totals.netAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-orange-100 text-sm">Discount Given</p>
          </div>
          <p className="text-3xl font-bold">₹{totals.discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-amber-100 text-sm">Tax Amount</p>
          </div>
          <p className="text-3xl font-bold">₹{totals.taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6 print:shadow-none">
        <div className="p-4 border-b border-slate-200 print:hidden">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search orders..."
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
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Order No</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Customer</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Branch</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Total</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Discount</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Tax</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Net Amount</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700 print:hidden">Actions</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700 print:hidden">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <React.Fragment key={order.id}>
                  <tr className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4 text-sm font-mono text-slate-700">
                      <div className="flex items-center gap-2">
                        {order.order_no}
                        {order.order_type === 'quick' && (
                          <span className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-700">
                            Quick
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-600">
                      {new Date(order.order_date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-600">{order.customer_name}</td>
                    <td className="py-3 px-4 text-sm text-slate-600">{order.branch_name}</td>
                    <td className="py-3 px-4 text-sm text-right text-slate-600">
                      {order.order_type === 'quick' ? (
                        <span className="text-slate-400">-</span>
                      ) : (
                        `₹${order.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-right text-slate-600">
                      {order.order_type === 'quick' ? (
                        <span className="text-slate-400">-</span>
                      ) : (
                        `₹${order.discount_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-right text-slate-600">
                      {order.order_type === 'quick' ? (
                        <span className="text-slate-400">-</span>
                      ) : (
                        `₹${order.tax_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-right font-medium text-slate-700">
                      {order.order_type === 'quick' ? (
                        <span className="text-slate-400">-</span>
                      ) : (
                        `₹${order.net_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          order.order_status === 'confirmed'
                            ? 'bg-green-100 text-green-700'
                            : order.order_status === 'pending'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {order.order_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 print:hidden">
                      <div className="flex items-center justify-center gap-2">
                        {!isCustomer() && order.order_type !== 'quick' && (
                          <button
                            onClick={() => handleEdit(order)}
                            className="p-1 hover:bg-blue-50 text-blue-600 rounded transition"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handlePrint(order)}
                          className="p-1 hover:bg-green-50 text-green-600 rounded transition"
                          title="Print"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {!isCustomer() && (
                          <button
                            onClick={() => handleDelete(order.id)}
                            className="p-1 hover:bg-red-50 text-red-600 rounded transition"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center print:hidden">
                      {order.order_type === 'regular' ? (
                        <button
                          onClick={() => toggleOrderExpand(order.id, order.order_type)}
                          className="p-1 hover:bg-blue-50 text-blue-600 rounded transition"
                        >
                          {expandedOrder === order.id ? (
                            <ChevronDown className="w-5 h-5" />
                          ) : (
                            <ChevronRight className="w-5 h-5" />
                          )}
                        </button>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                  {expandedOrder === order.id && expandedOrderDetails[order.id] && (
                    <tr className="print:hidden">
                      <td colSpan={11} className="bg-slate-50 p-4">
                        <div className="bg-white rounded-lg border border-slate-200 p-4">
                          <h4 className="text-sm font-semibold text-slate-800 mb-3">Order Line Items</h4>
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-slate-200">
                                <th className="text-left py-2 px-2 text-xs font-semibold text-slate-700">Product</th>
                                <th className="text-left py-2 px-2 text-xs font-semibold text-slate-700">Brand</th>
                                <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Qty</th>
                                <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Price</th>
                                <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Discount</th>
                                <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Tax</th>
                                <th className="text-right py-2 px-2 text-xs font-semibold text-slate-700">Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {expandedOrderDetails[order.id].map((detail, idx) => (
                                <tr key={idx} className="border-b border-slate-100">
                                  <td className="py-2 px-2 text-xs text-slate-600">{detail.product_name}</td>
                                  <td className="py-2 px-2 text-xs text-slate-600">{detail.brand_name}</td>
                                  <td className="py-2 px-2 text-xs text-right text-slate-600">{detail.quantity}</td>
                                  <td className="py-2 px-2 text-xs text-right text-slate-600">₹{detail.unit_price.toFixed(2)}</td>
                                  <td className="py-2 px-2 text-xs text-right text-slate-600">₹{detail.discount_amount.toFixed(2)}</td>
                                  <td className="py-2 px-2 text-xs text-right text-slate-600">₹{detail.tax_amount.toFixed(2)}</td>
                                  <td className="py-2 px-2 text-xs text-right font-medium text-slate-700">₹{detail.line_total.toFixed(2)}</td>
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

            {filteredOrders.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <p className="text-lg font-medium">No orders found</p>
                <p className="text-sm mt-1">Try adjusting your filters</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showEditModal && editingOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-slate-800">Edit Order: {editingOrder.order_no}</h3>
              <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-slate-100 rounded-lg transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Order No</label>
                  <input
                    type="text"
                    value={editingOrder.order_no}
                    disabled
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Order Date</label>
                  <input
                    type="date"
                    value={editingOrder.order_date}
                    onChange={(e) => setEditingOrder({ ...editingOrder, order_date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Customer</label>
                  <select
                    value={selectedCustomer?.id || ''}
                    onChange={(e) => {
                      const customer = allCustomers.find(c => c.id === e.target.value);
                      if (customer) {
                        setSelectedCustomer(customer);
                        setEditingOrder({ ...editingOrder, customer_id: customer.id });
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Customer</option>
                    {allCustomers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.customer_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Payment Terms</label>
                  <input
                    type="text"
                    value={editingOrder.payment_terms || ''}
                    onChange={(e) => setEditingOrder({ ...editingOrder, payment_terms: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Cash, Credit, 30 days"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Order Status</label>
                  <select
                    value={editingOrder.order_status || 'draft'}
                    onChange={(e) => setEditingOrder({ ...editingOrder, order_status: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="draft">Draft</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-slate-800 mb-3">Order Details</h4>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left py-2 px-2 text-sm font-semibold text-slate-700">Product</th>
                        <th className="text-right py-2 px-2 text-sm font-semibold text-slate-700">Qty</th>
                        <th className="text-right py-2 px-2 text-sm font-semibold text-slate-700">Price</th>
                        <th className="text-right py-2 px-2 text-sm font-semibold text-slate-700">Disc %</th>
                        <th className="text-right py-2 px-2 text-sm font-semibold text-slate-700">Tax %</th>
                        <th className="text-right py-2 px-2 text-sm font-semibold text-slate-700">Total</th>
                        <th className="text-center py-2 px-2 text-sm font-semibold text-slate-700">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderDetails.map((line, index) => (
                        <tr key={index} className="border-b border-slate-100">
                          <td className="py-2 px-2 text-sm">{line.product_name}</td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              value={line.quantity}
                              onChange={(e) => updateOrderLine(index, 'quantity', parseFloat(e.target.value))}
                              className="w-20 px-2 py-1 border border-slate-300 rounded text-right text-sm"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              step="0.01"
                              value={line.unit_price}
                              onChange={(e) => updateOrderLine(index, 'unit_price', parseFloat(e.target.value))}
                              className="w-24 px-2 py-1 border border-slate-300 rounded text-right text-sm"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              step="0.01"
                              value={line.discount_percentage}
                              onChange={(e) => updateOrderLine(index, 'discount_percentage', parseFloat(e.target.value))}
                              className="w-20 px-2 py-1 border border-slate-300 rounded text-right text-sm"
                            />
                          </td>
                          <td className="py-2 px-2 text-right text-sm">{line.tax_percentage}%</td>
                          <td className="py-2 px-2 text-right text-sm font-medium">
                            ₹{line.line_total.toFixed(2)}
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              onClick={() => removeOrderLine(index)}
                              className="p-1 hover:bg-red-50 text-red-600 rounded transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSaveEdit}
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPrintModal && selectedOrderToPrint && (
        <OrderPrintModal
          order={selectedOrderToPrint}
          onClose={() => {
            setShowPrintModal(false);
            setSelectedOrderToPrint(null);
          }}
        />
      )}
    </div>
  );
}

interface OrderPrintModalProps {
  order: OrderHeader;
  onClose: () => void;
}

function OrderPrintModal({ order, onClose }: OrderPrintModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<OrderDetail[]>([]);
  const [company, setCompany] = useState<any>(null);
  const [branch, setBranch] = useState<any>(null);
  const [customer, setCustomer] = useState<any>(null);
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [companyData, customerData] = await Promise.all([
      supabase.from('company_master_tbl').select('*').eq('is_active', true).maybeSingle(),
      supabase.from('customer_master_tbl').select('*').eq('id', order.customer_id).maybeSingle()
    ]);

    setCompany(companyData.data);
    setCustomer(customerData.data);

    if (order.branch_name && order.branch_name !== '-') {
      const { data } = await supabase
        .from('branch_master_tbl')
        .select('*')
        .eq('branch_name', order.branch_name)
        .eq('is_active', true)
        .maybeSingle();
      setBranch(data);
    }

    if (order.order_type === 'quick') {
      const { data } = await supabase
        .from('quick_order_tbl')
        .select('order_image_url_1, order_image_url_2, order_image_url_3, order_image_url_4, order_image_url_5')
        .eq('id', order.id)
        .maybeSingle();

      if (data) {
        const urls = [data.order_image_url_1, data.order_image_url_2, data.order_image_url_3, data.order_image_url_4, data.order_image_url_5].filter(Boolean);
        setImages(urls);
      }
    } else {
      const { data } = await supabase
        .from('sale_order_detail_tbl')
        .select(`
          id, line_no, product_id, quantity, unit_price, discount_percentage, discount_amount,
          tax_percentage, tax_amount, line_total, notes,
          product_master_tbl!sale_order_detail_tbl_product_id_fkey (product_code, product_name),
          brand_master_tbl!sale_order_detail_tbl_brand_id_fkey (brand_name)
        `)
        .eq('order_id', order.id)
        .order('line_no');

      if (data) {
        setDetails(data.map((d: any) => ({
          id: d.id,
          line_no: d.line_no,
          product_id: d.product_id,
          product_code: d.product_master_tbl?.product_code || '',
          product_name: d.product_master_tbl?.product_name || '',
          brand_name: d.brand_master_tbl?.brand_name || '',
          quantity: d.quantity,
          unit_price: d.unit_price,
          discount_percentage: d.discount_percentage,
          discount_amount: d.discount_amount,
          tax_percentage: d.tax_percentage,
          tax_amount: d.tax_amount,
          line_total: d.line_total,
          notes: d.notes || ''
        })));
      }
    }

    setLoading(false);
  };

  const downloadImages = async () => {
    for (let i = 0; i < images.length; i++) {
      try {
        const response = await fetch(images[i]);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${order.order_no}_${i + 1}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        if (i < images.length - 1) await new Promise(r => setTimeout(r, 500));
      } catch (error) {
        alert(`Failed to download image ${i + 1}`);
      }
    }
  };

  const exportToCSV = () => {
    const headers = ['Brand', 'Code', 'Product', 'Qty', 'Price', 'Disc%', 'Tax%', 'Total'];
    const rows = details.map(d => [d.brand_name, d.product_code, d.product_name, d.quantity, d.unit_price.toFixed(2), d.discount_percentage.toFixed(2), d.tax_percentage.toFixed(2), d.line_total.toFixed(2)]);
    const content = [[`Order: ${order.order_no}`], [`Customer: ${customer?.customer_name}`], [`Date: ${new Date(order.order_date).toLocaleDateString()}`], [], headers, ...rows, [], ['', '', '', '', '', '', 'Total', order.total_amount.toFixed(2)], ['', '', '', '', '', '', 'Discount', order.discount_amount.toFixed(2)], ['', '', '', '', '', '', 'Tax', order.tax_amount.toFixed(2)], ['', '', '', '', '', '', 'Net', order.net_amount.toFixed(2)]].map(r => r.join(',')).join('\n');
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${order.order_no}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportToExcel = () => {
    let content = `<h2>Order: ${order.order_no}</h2><p>Customer: ${customer?.customer_name}</p><p>Date: ${new Date(order.order_date).toLocaleDateString()}</p><table border="1"><tr><th>Brand</th><th>Code</th><th>Product</th><th>Qty</th><th>Price</th><th>Disc%</th><th>Tax%</th><th>Total</th></tr>`;
    details.forEach(d => {
      content += `<tr><td>${d.brand_name}</td><td>${d.product_code}</td><td>${d.product_name}</td><td>${d.quantity}</td><td>${d.unit_price.toFixed(2)}</td><td>${d.discount_percentage.toFixed(2)}</td><td>${d.tax_percentage.toFixed(2)}</td><td>${d.line_total.toFixed(2)}</td></tr>`;
    });
    content += `</table><p>Total: ₹${order.total_amount.toFixed(2)}</p><p>Discount: ₹${order.discount_amount.toFixed(2)}</p><p>Tax: ₹${order.tax_amount.toFixed(2)}</p><p>Net: ₹${order.net_amount.toFixed(2)}</p>`;
    const blob = new Blob([content], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${order.order_no}.xls`;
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
            <h3 className="text-xl font-semibold">{order.order_type === 'quick' ? 'Quick Order' : 'Sale Order'}</h3>
            <div className="flex gap-2">
              {order.order_type === 'quick' ? (
                <button onClick={downloadImages} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  <Download className="w-4 h-4" />
                  Download
                </button>
              ) : (
                <>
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
                </>
              )}
              <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 print:p-0">
            {order.order_type === 'quick' && images.length > 0 ? (
              <div className="space-y-4">
                <div className="text-center mb-4 print:hidden">
                  <h2 className="text-xl font-bold">Quick Order: {order.order_no}</h2>
                  <p className="text-sm text-slate-600">Customer: {customer?.customer_name}</p>
                </div>
                {images.map((url, i) => (
                  <div key={i} className="border rounded-lg overflow-hidden">
                    <div className="bg-slate-100 p-2 border-b">
                      <p className="text-sm font-semibold">Image {i + 1} of {images.length}</p>
                    </div>
                    <div className="p-4 flex justify-center bg-slate-50">
                      <img src={url} alt={`Order ${i + 1}`} className="max-w-full h-auto" style={{ maxHeight: '600px' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div>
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
                      <h2 className="text-2xl font-bold">SALE ORDER</h2>
                      <div className="text-sm mt-1">
                        <span className="font-semibold">Order: {order.order_no}</span>
                        <span className="mx-2">|</span>
                        <span>Date: {new Date(order.order_date).toLocaleDateString()}</span>
                        <span className="mx-2">|</span>
                        <span>By: {user?.full_name}</span>
                      </div>
                      {order.edited_at && (
                        <div className="text-sm text-red-600 font-semibold mt-1">
                          Edited: {new Date(order.edited_at).toLocaleString()}
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                      <div><span className="font-medium">Customer:</span> <span className="font-semibold">{customer?.customer_name}</span></div>
                      <div><span className="font-medium">Code:</span> <span className="font-semibold">{customer?.customer_code}</span></div>
                      <div className="col-span-2"><span className="font-medium">Address:</span> {customer?.address_line1}, {customer?.city}</div>
                      <div><span className="font-medium">Phone:</span> {customer?.mobile_no}</div>
                      <div><span className="font-medium">Payment:</span> {order.payment_terms}</div>
                    </div>
                  </div>
                </div>

                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-100 border-b-2 border-black">
                      <th className="text-left py-1 px-2">Brand</th>
                      <th className="text-left py-1 px-2">Code</th>
                      <th className="text-left py-1 px-2">Product</th>
                      <th className="text-center py-1 px-2">Qty</th>
                      <th className="text-right py-1 px-2">Price</th>
                      <th className="text-right py-1 px-2">Disc%</th>
                      <th className="text-right py-1 px-2">Tax%</th>
                      <th className="text-right py-1 px-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.map(d => (
                      <React.Fragment key={d.id}>
                        <tr className={d.notes ? '' : 'border-b border-gray-300'}>
                          <td className="py-1 px-2">{d.brand_name}</td>
                          <td className="py-1 px-2 font-mono">{d.product_code}</td>
                          <td className="py-1 px-2">{d.product_name}</td>
                          <td className="py-1 px-2 text-center">{d.quantity}</td>
                          <td className="py-1 px-2 text-right">₹{d.unit_price.toFixed(2)}</td>
                          <td className="py-1 px-2 text-right">{d.discount_percentage.toFixed(2)}%</td>
                          <td className="py-1 px-2 text-right">{d.tax_percentage.toFixed(2)}%</td>
                          <td className="py-1 px-2 text-right font-semibold">₹{d.line_total.toFixed(2)}</td>
                        </tr>
                        {d.notes && (
                          <tr className="border-b border-gray-300">
                            <td colSpan={8} className="py-1 px-2 italic bg-gray-50 text-sm">
                              <span className="font-semibold">Note:</span> {d.notes}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>

                <div className="mt-4 flex justify-end">
                  <div className="w-64 border-2 border-black rounded p-2">
                    <div className="flex justify-between py-1 text-sm border-b"><span>Subtotal:</span><span>₹{order.total_amount.toFixed(2)}</span></div>
                    <div className="flex justify-between py-1 text-sm border-b"><span>Discount:</span><span>₹{order.discount_amount.toFixed(2)}</span></div>
                    <div className="flex justify-between py-1 text-sm border-b"><span>Tax:</span><span>₹{order.tax_amount.toFixed(2)}</span></div>
                    <div className="flex justify-between py-2 border-t-2 border-black font-bold"><span>Net Amount:</span><span>₹{order.net_amount.toFixed(2)}</span></div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t-2 border-black text-center">
                  <p className="text-sm">Thank you for your business!</p>
                  <p className="text-base font-medium mt-1">MG-SalesForce</p>
                </div>
              </div>
            )}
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

          .mt-4 {
            margin-top: 8px !important;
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

          .grid {
            gap: 3px !important;
          }

          .gap-x-3 {
            column-gap: 6px !important;
          }

          .gap-y-1 {
            row-gap: 2px !important;
          }

          .w-64 {
            width: 200px !important;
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

          .bg-gray-50 {
            background-color: #f9fafb !important;
          }

          .bg-gray-100 {
            background-color: #f3f4f6 !important;
          }

          .italic {
            font-style: italic !important;
          }

          .font-mono {
            font-family: 'Courier New', monospace !important;
          }
        }
      `}</style>
    </>
  );
}
