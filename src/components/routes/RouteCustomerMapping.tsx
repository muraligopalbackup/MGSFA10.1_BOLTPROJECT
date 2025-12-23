import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Search, Edit2, Save, X, Upload, Download } from 'lucide-react';

interface Route {
  id: string;
  route_code: string;
  route_name: string;
}

interface MappedCustomer {
  id: string;
  customer_id: string;
  customer_code: string;
  customer_name: string;
  route_id: string;
  route_code: string;
  route_name: string;
  mapping_id: string;
}

interface UnmappedCustomer {
  id: string;
  customer_code: string;
  customer_name: string;
}

export default function RouteCustomerMapping() {
  useAuth();
  const [activeTab, setActiveTab] = useState<'mapped' | 'unmapped'>('mapped');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [mappedCustomers, setMappedCustomers] = useState<MappedCustomer[]>([]);
  const [filteredMapped, setFilteredMapped] = useState<MappedCustomer[]>([]);
  const [unmappedCustomers, setUnmappedCustomers] = useState<UnmappedCustomer[]>([]);
  const [filteredUnmapped, setFilteredUnmapped] = useState<UnmappedCustomer[]>([]);

  const [routes, setRoutes] = useState<Route[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [routeFilter, setRouteFilter] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRoute, setEditRoute] = useState('');

  const [selectedCustomers, setSelectedCustomers] = useState<Set<string>>(new Set());
  const [bulkRouteId, setBulkRouteId] = useState('');

  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchRoutes();
    fetchData();
  }, []);

  useEffect(() => {
    filterData();
  }, [mappedCustomers, unmappedCustomers, searchTerm, routeFilter]);

  const fetchRoutes = async () => {
    try {
      const { data } = await supabase
        .from('route_master_tbl')
        .select('id, route_code, route_name')
        .eq('is_active', true)
        .order('route_name');

      if (data) setRoutes(data);
    } catch (error) {
      console.error('Error fetching routes:', error);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: mappedData, error: mappedError } = await supabase
        .from('route_customer_mapping_tbl')
        .select(`
          id,
          customer_id,
          route_id,
          customer_master_tbl (
            customer_code,
            customer_name
          ),
          route_master_tbl (
            route_code,
            route_name
          )
        `)
        .eq('is_active', true)
        .order('customer_master_tbl(customer_name)')
        .limit(100000);

      if (mappedError) throw mappedError;

      const formatted = mappedData?.map((item: any) => ({
        id: item.customer_id,
        customer_id: item.customer_id,
        customer_code: item.customer_master_tbl?.customer_code || '',
        customer_name: item.customer_master_tbl?.customer_name || '',
        route_id: item.route_id,
        route_code: item.route_master_tbl?.route_code || '',
        route_name: item.route_master_tbl?.route_name || '',
        mapping_id: item.id,
      })) || [];

      setMappedCustomers(formatted);

      const mappedCustomerIds = formatted.map((c: MappedCustomer) => c.customer_id);

      const { data: allCustomers, error: customersError } = await supabase
        .from('customer_master_tbl')
        .select('id, customer_code, customer_name')
        .eq('is_active', true)
        .order('customer_name');

      if (customersError) throw customersError;

      const unmapped = allCustomers?.filter(c => !mappedCustomerIds.includes(c.id)) || [];
      setUnmappedCustomers(unmapped);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const dataToExport = activeTab === 'mapped' ? filteredMapped : filteredUnmapped;

    if (dataToExport.length === 0) {
      alert('No data to export');
      return;
    }

    let csvContent = '';

    if (activeTab === 'mapped') {
      csvContent = 'Customer Code,Customer Name,Route Code,Route Name\n';
      (dataToExport as MappedCustomer[]).forEach(item => {
        csvContent += `"${item.customer_code}","${item.customer_name}","${item.route_code}","${item.route_name}"\n`;
      });
    } else {
      csvContent = 'Customer Code,Customer Name\n';
      (dataToExport as UnmappedCustomer[]).forEach(item => {
        csvContent += `"${item.customer_code}","${item.customer_name}"\n`;
      });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `route_customer_mapping_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filterData = () => {
    let filteredMappedData = mappedCustomers;
    let filteredUnmappedData = unmappedCustomers;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filteredMappedData = filteredMappedData.filter(
        (c) =>
          c.customer_name.toLowerCase().includes(search) ||
          c.customer_code.toLowerCase().includes(search) ||
          c.route_name.toLowerCase().includes(search) ||
          c.route_code.toLowerCase().includes(search)
      );

      filteredUnmappedData = filteredUnmappedData.filter(
        (c) =>
          c.customer_name.toLowerCase().includes(search) ||
          c.customer_code.toLowerCase().includes(search)
      );
    }

    if (routeFilter && activeTab === 'mapped') {
      filteredMappedData = filteredMappedData.filter((c) => c.route_id === routeFilter);
    }

    setFilteredMapped(filteredMappedData);
    setFilteredUnmapped(filteredUnmappedData);
  };

  const handleEdit = (customer: MappedCustomer) => {
    setEditingId(customer.customer_id);
    setEditRoute(customer.route_id);
  };

  const handleSaveEdit = async (mappingId: string) => {
    if (!editRoute) {
      alert('Please select a route');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('route_customer_mapping_tbl')
        .update({ route_id: editRoute })
        .eq('id', mappingId);

      if (error) throw error;

      setEditingId(null);
      await fetchData();
    } catch (error) {
      console.error('Error updating mapping:', error);
      alert('Error updating mapping. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditRoute('');
  };

  const toggleCustomerSelection = (customerId: string) => {
    const newSelection = new Set(selectedCustomers);
    if (newSelection.has(customerId)) {
      newSelection.delete(customerId);
    } else {
      newSelection.add(customerId);
    }
    setSelectedCustomers(newSelection);
  };

  const handleBulkMap = async () => {
    if (selectedCustomers.size === 0) {
      alert('Please select at least one customer');
      return;
    }

    if (!bulkRouteId) {
      alert('Please select a route');
      return;
    }

    setSaving(true);
    try {
      const mappingsToInsert = Array.from(selectedCustomers).map(customerId => ({
        customer_id: customerId,
        route_id: bulkRouteId,
        is_active: true,
      }));

      const { error } = await supabase
        .from('route_customer_mapping_tbl')
        .insert(mappingsToInsert);

      if (error) throw error;

      setSelectedCustomers(new Set());
      setBulkRouteId('');
      await fetchData();
    } catch (error) {
      console.error('Error mapping customers:', error);
      alert('Error mapping customers. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const downloadTemplate = () => {
    const headers = ['customer_name', 'route_name'];
    const csvContent = headers.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'route_customer_mapping_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      alert('Please select a CSV file');
      return;
    }

    setUploading(true);
    const referenceNo = `RCM-${Date.now()}`;

    try {
      const text = await bulkFile.text();
      const lines = text.split('\n');

      const { data: allCustomers } = await supabase
        .from('customer_master_tbl')
        .select('id, customer_name');

      const { data: allRoutes } = await supabase
        .from('route_master_tbl')
        .select('id, route_name');

      const { data: existingMappings } = await supabase
        .from('route_customer_mapping_tbl')
        .select('id, customer_id, route_id');

      const customerMap = new Map(
        allCustomers?.map(c => [c.customer_name.toLowerCase(), c.id]) || []
      );
      const routeMap = new Map(
        allRoutes?.map(r => [r.route_name.toLowerCase(), r.id]) || []
      );
      const existingMap = new Map(
        existingMappings?.map(m => [m.customer_id, { id: m.id, route_id: m.route_id }]) || []
      );

      const mappingsToInsert = [];
      const mappingsToUpdate = [];
      const errorRecords = [];
      let successCount = 0;
      let errorCount = 0;

      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;

        const values = lines[i].split(',').map(v => v.trim());
        const customerName = values[0];
        const routeName = values[1];

        if (!customerName || !routeName) {
          errorCount++;
          errorRecords.push({
            reference_no: referenceNo,
            screen_name: 'Route-Customer Mapping',
            row_number: i + 1,
            error_message: 'Missing customer name or route name',
            row_data: { customer_name: customerName, route_name: routeName },
          });
          continue;
        }

        const customerId = customerMap.get(customerName.toLowerCase());
        const routeId = routeMap.get(routeName.toLowerCase());

        if (!customerId) {
          errorCount++;
          errorRecords.push({
            reference_no: referenceNo,
            screen_name: 'Route-Customer Mapping',
            row_number: i + 1,
            error_message: `Customer not found: ${customerName}`,
            row_data: { customer_name: customerName, route_name: routeName },
          });
          continue;
        }

        if (!routeId) {
          errorCount++;
          errorRecords.push({
            reference_no: referenceNo,
            screen_name: 'Route-Customer Mapping',
            row_number: i + 1,
            error_message: `Route not found: ${routeName}`,
            row_data: { customer_name: customerName, route_name: routeName },
          });
          continue;
        }

        const existing = existingMap.get(customerId);

        if (existing) {
          if (existing.route_id !== routeId) {
            mappingsToUpdate.push({
              id: existing.id,
              route_id: routeId,
            });
          }
          successCount++;
        } else {
          mappingsToInsert.push({
            route_id: routeId,
            customer_id: customerId,
            is_active: true,
          });
          successCount++;
        }
      }

      if (errorRecords.length > 0) {
        await supabase.from('upload_error_tbl').insert(errorRecords);
      }

      if (mappingsToUpdate.length > 0) {
        for (const mapping of mappingsToUpdate) {
          await supabase
            .from('route_customer_mapping_tbl')
            .update({ route_id: mapping.route_id, is_active: true })
            .eq('id', mapping.id);
        }
      }

      if (mappingsToInsert.length > 0) {
        const { error } = await supabase
          .from('route_customer_mapping_tbl')
          .insert(mappingsToInsert);

        if (error) throw error;
      }

      if (errorCount > 0) {
        alert(`Upload completed!\n\nSuccessful: ${successCount}\nErrors: ${errorCount}\n\nReference: ${referenceNo}\n\nCheck the error log for details.`);
      } else {
        alert(`Successfully processed ${successCount} mappings!`);
      }

      setShowBulkUpload(false);
      setBulkFile(null);
      await fetchData();
    } catch (error) {
      console.error('Error uploading mappings:', error);
      alert('Error uploading mappings. Please check your file format.');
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
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Route-Customer Mapping</h1>
        <p className="text-slate-600">Manage customer-route assignments</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="border-b border-slate-200">
          <div className="flex">
            <button
              onClick={() => {
                setActiveTab('mapped');
                setSearchTerm('');
                setRouteFilter('');
                setSelectedCustomers(new Set());
              }}
              className={`px-6 py-4 font-medium transition ${
                activeTab === 'mapped'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Mapped Customers ({mappedCustomers.length})
            </button>
            <button
              onClick={() => {
                setActiveTab('unmapped');
                setSearchTerm('');
                setRouteFilter('');
                setEditingId(null);
              }}
              className={`px-6 py-4 font-medium transition ${
                activeTab === 'unmapped'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Unmapped Customers ({unmappedCustomers.length})
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder={`Search by customer ${activeTab === 'mapped' ? 'or route' : ''}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            {activeTab === 'mapped' && (
              <select
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value)}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Routes</option>
                {routes.map(route => (
                  <option key={route.id} value={route.id}>
                    {route.route_code} - {route.route_name}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export</span>
            </button>
            <button
              onClick={() => setShowBulkUpload(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
            >
              <Upload className="w-4 h-4" />
              <span className="hidden sm:inline">Bulk Upload</span>
            </button>
          </div>
        </div>

        {activeTab === 'mapped' ? (
          <div className="p-4">
            <div className="text-sm text-slate-600 mb-4">
              Showing {filteredMapped.length} of {mappedCustomers.length} mapped customers
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Customer Code</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Customer Name</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Route</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMapped.map((customer) => (
                    <tr key={customer.customer_id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4 text-sm font-mono text-slate-700">{customer.customer_code}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">{customer.customer_name}</td>
                      <td className="py-3 px-4">
                        {editingId === customer.customer_id ? (
                          <select
                            value={editRoute}
                            onChange={(e) => setEditRoute(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          >
                            <option value="">Select Route</option>
                            {routes.map(route => (
                              <option key={route.id} value={route.id}>
                                {route.route_code} - {route.route_name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-sm text-slate-700">
                            {customer.route_code} - {customer.route_name}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {editingId === customer.customer_id ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSaveEdit(customer.mapping_id)}
                              disabled={saving}
                              className="p-1 hover:bg-green-50 text-green-600 rounded transition disabled:opacity-50"
                              title="Save"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="p-1 hover:bg-red-50 text-red-600 rounded transition"
                              title="Cancel"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleEdit(customer)}
                            className="p-1 hover:bg-blue-50 text-blue-600 rounded transition"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredMapped.length === 0 && (
                <div className="text-center py-12 text-slate-500">
                  <p className="text-lg font-medium">No mapped customers found</p>
                  <p className="text-sm mt-1">Try adjusting your search or filters</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-4">
            {selectedCustomers.size > 0 && (
              <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      {selectedCustomers.size} customer{selectedCustomers.size > 1 ? 's' : ''} selected
                    </p>
                    <p className="text-xs text-blue-700 mt-1">Select a route to map these customers</p>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <select
                      value={bulkRouteId}
                      onChange={(e) => setBulkRouteId(e.target.value)}
                      className="flex-1 sm:w-64 px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    >
                      <option value="">Select Route</option>
                      {routes.map(route => (
                        <option key={route.id} value={route.id}>
                          {route.route_code} - {route.route_name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleBulkMap}
                      disabled={!bulkRouteId || saving}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 text-sm font-medium whitespace-nowrap"
                    >
                      {saving ? 'Mapping...' : 'Map Selected'}
                    </button>
                    <button
                      onClick={() => setSelectedCustomers(new Set())}
                      className="px-3 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition text-sm"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="text-sm text-slate-600 mb-4">
              Showing {filteredUnmapped.length} of {unmappedCustomers.length} unmapped customers
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 w-12">
                      <input
                        type="checkbox"
                        checked={filteredUnmapped.length > 0 && filteredUnmapped.every(c => selectedCustomers.has(c.id))}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCustomers(new Set([...selectedCustomers, ...filteredUnmapped.map(c => c.id)]));
                          } else {
                            const newSelection = new Set(selectedCustomers);
                            filteredUnmapped.forEach(c => newSelection.delete(c.id));
                            setSelectedCustomers(newSelection);
                          }
                        }}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      />
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Customer Code</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Customer Name</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUnmapped.map((customer) => (
                    <tr key={customer.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedCustomers.has(customer.id)}
                          onChange={() => toggleCustomerSelection(customer.id)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                        />
                      </td>
                      <td className="py-3 px-4 text-sm font-mono text-slate-700">{customer.customer_code}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">{customer.customer_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredUnmapped.length === 0 && (
                <div className="text-center py-12 text-slate-500">
                  <p className="text-lg font-medium">No unmapped customers found</p>
                  <p className="text-sm mt-1">All customers are mapped to routes or try adjusting your search</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showBulkUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full">
            <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-slate-800">Bulk Upload Route-Customer Mappings</h3>
              <button onClick={() => setShowBulkUpload(false)} className="p-2 hover:bg-slate-100 rounded-lg transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Instructions:</h4>
                <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
                  <li>Download the CSV template</li>
                  <li>Fill in customer_name and route_name columns</li>
                  <li>Upload the completed CSV file</li>
                  <li>If a customer already has a route, it will be updated</li>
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
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Upload CSV File
                </label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setBulkFile(e.target.files?.[0] || null)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleBulkUpload}
                  disabled={!bulkFile || uploading}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
                <button
                  onClick={() => setShowBulkUpload(false)}
                  className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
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
