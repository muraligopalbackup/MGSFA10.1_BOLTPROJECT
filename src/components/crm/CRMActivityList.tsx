import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, X, Save, Search, Filter, AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface CRMActivity {
  id: string;
  activity_no: string;
  customer_id: string;
  customer_name: string;
  customer_code: string;
  mobile_no: string;
  route_name: string;
  assigned_to: string;
  assigned_to_name: string;
  day_of_week: string | null;
  activity_type: string;
  notes: string;
  next_followup_date: string | null;
  status: string;
  priority: string;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}

interface Customer {
  id: string;
  customer_code: string;
  customer_name: string;
  mobile_no: string;
}

interface UserOption {
  id: string;
  full_name: string;
}

export default function CRMActivityList() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<CRMActivity[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<CRMActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingActivity, setEditingActivity] = useState<CRMActivity | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [users, setUsers] = useState<UserOption[]>([]);

  const [formData, setFormData] = useState({
    customer_id: '',
    assigned_to: '',
    day_of_week: '',
    activity_type: 'collect_orders',
    notes: '',
    next_followup_date: '',
    priority: 'medium',
  });

  const [saving, setSaving] = useState(false);

  const activityTypes = [
    { value: 'collect_orders', label: 'Collect Orders' },
    { value: 'followup_collection', label: 'Followup for Collection' },
    { value: 'sales_return', label: 'Sales Return' },
    { value: 'price_difference', label: 'Price Difference' },
    { value: 'general_inquiry', label: 'General Inquiry' },
    { value: 'complaint', label: 'Complaint' },
    { value: 'other', label: 'Other' },
  ];

  const daysOfWeek = [
    { value: '', label: 'Not Specific' },
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' },
  ];

  useEffect(() => {
    fetchActivities();
    fetchUsers();
  }, []);

  useEffect(() => {
    filterActivities();
  }, [activities, searchTerm, statusFilter, priorityFilter]);

  useEffect(() => {
    if (customerSearch.length >= 2) {
      searchCustomers(customerSearch);
    } else {
      setCustomers([]);
    }
  }, [customerSearch]);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('crm_activity_tbl')
        .select(`
          *,
          customer_master_tbl!crm_activity_tbl_customer_id_fkey (
            customer_code,
            customer_name,
            mobile_no
          ),
          route_master_tbl!crm_activity_tbl_route_id_fkey (
            route_name
          ),
          assigned_user:user_master_tbl!crm_activity_tbl_assigned_to_fkey (
            full_name
          ),
          created_user:user_master_tbl!crm_activity_tbl_created_by_fkey (
            full_name
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formatted: CRMActivity[] = data?.map((a: any) => ({
        id: a.id,
        activity_no: a.activity_no,
        customer_id: a.customer_id,
        customer_name: a.customer_master_tbl?.customer_name || 'Unknown',
        customer_code: a.customer_master_tbl?.customer_code || '',
        mobile_no: a.customer_master_tbl?.mobile_no || '',
        route_name: a.route_master_tbl?.route_name || 'N/A',
        assigned_to: a.assigned_to,
        assigned_to_name: a.assigned_user?.full_name || 'Unassigned',
        day_of_week: a.day_of_week,
        activity_type: a.activity_type,
        notes: a.notes || '',
        next_followup_date: a.next_followup_date,
        status: a.status,
        priority: a.priority,
        created_by_name: a.created_user?.full_name || '',
        created_at: a.created_at,
        updated_at: a.updated_at,
      })) || [];

      setActivities(formatted);
    } catch (error) {
      console.error('Error fetching activities:', error);
      alert('Error loading CRM activities');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    const { data } = await supabase
      .from('user_master_tbl')
      .select('id, full_name')
      .eq('is_active', true)
      .order('full_name');

    if (data) setUsers(data);
  };

  const searchCustomers = async (search: string) => {
    const { data } = await supabase
      .from('customer_master_tbl')
      .select('id, customer_code, customer_name, mobile_no')
      .eq('is_active', true)
      .or(`customer_code.ilike.%${search}%,customer_name.ilike.%${search}%`)
      .limit(10);

    if (data) setCustomers(data);
  };

  const filterActivities = () => {
    let filtered = activities;

    if (searchTerm) {
      filtered = filtered.filter(a =>
        a.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.customer_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.activity_no.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(a => a.status === statusFilter);
    }

    if (priorityFilter !== 'all') {
      filtered = filtered.filter(a => a.priority === priorityFilter);
    }

    setFilteredActivities(filtered);
  };

  const openModal = (activity?: CRMActivity) => {
    if (activity) {
      setEditingActivity(activity);
      setSelectedCustomer({
        id: activity.customer_id,
        customer_code: activity.customer_code,
        customer_name: activity.customer_name,
        mobile_no: activity.mobile_no,
      });
      setCustomerSearch(`${activity.customer_code} - ${activity.customer_name}`);
      setFormData({
        customer_id: activity.customer_id,
        assigned_to: activity.assigned_to,
        day_of_week: activity.day_of_week || '',
        activity_type: activity.activity_type,
        notes: activity.notes,
        next_followup_date: activity.next_followup_date || '',
        priority: activity.priority,
      });
    } else {
      setEditingActivity(null);
      setSelectedCustomer(null);
      setCustomerSearch('');
      setFormData({
        customer_id: '',
        assigned_to: user?.id || '',
        day_of_week: '',
        activity_type: 'collect_orders',
        notes: '',
        next_followup_date: '',
        priority: 'medium',
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingActivity(null);
    setSelectedCustomer(null);
    setCustomerSearch('');
  };

  const selectCustomer = async (customer: Customer) => {
    setSelectedCustomer(customer);
    setCustomerSearch(`${customer.customer_code} - ${customer.customer_name}`);
    setCustomers([]);
    setFormData({ ...formData, customer_id: customer.id });

    const { data: routeMapping } = await supabase
      .from('route_customer_mapping_tbl')
      .select('route_id')
      .eq('customer_id', customer.id)
      .eq('is_active', true)
      .maybeSingle();

    if (routeMapping && user?.id) {
      const { data: userRouteData } = await supabase
        .from('route_user_mapping_tbl')
        .select('day_of_week')
        .eq('route_id', routeMapping.route_id)
        .eq('user_id', formData.assigned_to || user.id)
        .eq('is_active', true)
        .maybeSingle();

      if (userRouteData) {
        setFormData(prev => ({ ...prev, day_of_week: userRouteData.day_of_week || '' }));
      }
    }
  };

  const handleSave = async () => {
    if (!selectedCustomer) {
      alert('Please select a customer');
      return;
    }

    if (!formData.assigned_to) {
      alert('Please assign to a user');
      return;
    }

    setSaving(true);
    try {
      const { data: routeData } = await supabase
        .from('route_customer_mapping_tbl')
        .select('route_id')
        .eq('customer_id', formData.customer_id)
        .eq('is_active', true)
        .maybeSingle();

      if (editingActivity) {
        const { error } = await supabase
          .from('crm_activity_tbl')
          .update({
            assigned_to: formData.assigned_to,
            day_of_week: formData.day_of_week || null,
            activity_type: formData.activity_type,
            notes: formData.notes,
            next_followup_date: formData.next_followup_date || null,
            priority: formData.priority,
          })
          .eq('id', editingActivity.id);

        if (error) throw error;
        alert('CRM activity updated successfully!');
      } else {
        const activityNo = `CRM-${Date.now()}`;
        const { error } = await supabase
          .from('crm_activity_tbl')
          .insert([{
            activity_no: activityNo,
            customer_id: formData.customer_id,
            route_id: routeData?.route_id || null,
            assigned_to: formData.assigned_to,
            day_of_week: formData.day_of_week || null,
            activity_type: formData.activity_type,
            notes: formData.notes,
            next_followup_date: formData.next_followup_date || null,
            priority: formData.priority,
            status: 'open',
            created_by: user?.id,
          }]);

        if (error) throw error;
        alert('CRM activity created successfully!');
      }

      closeModal();
      fetchActivities();
    } catch (error) {
      console.error('Error saving activity:', error);
      alert('Error saving CRM activity');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (activityId: string, newStatus: string) => {
    try {
      const updateData: any = { status: newStatus };
      if (newStatus === 'closed') {
        updateData.closed_at = new Date().toISOString();
        updateData.closed_by = user?.id;
      }

      const { error } = await supabase
        .from('crm_activity_tbl')
        .update(updateData)
        .eq('id', activityId);

      if (error) throw error;
      fetchActivities();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Error updating status');
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      case 'low': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-700';
      case 'in_progress': return 'bg-orange-100 text-orange-700';
      case 'closed': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <AlertCircle className="w-4 h-4" />;
      case 'in_progress': return <Clock className="w-4 h-4" />;
      case 'closed': return <CheckCircle className="w-4 h-4" />;
      default: return null;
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
          <h1 className="text-3xl font-bold text-slate-800">CRM Activities</h1>
          <p className="text-slate-600 mt-1">Manage customer activities and follow-ups</p>
        </div>
        <button
          onClick={() => openModal()}
          className="flex items-center gap-2 px-4 py-2 bg-amazon-500 text-white rounded-lg hover:bg-amazon-600 transition"
        >
          <Plus className="w-5 h-5" />
          New Activity
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
        <div className="p-4 border-b border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search activities..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
              />
            </div>

            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
              >
                <option value="all">All Priority</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Activity No</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Customer</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Activity Type</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Assigned To</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Day</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Priority</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredActivities.map((activity) => (
                <tr key={activity.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 text-sm font-mono text-slate-700">{activity.activity_no}</td>
                  <td className="py-3 px-4">
                    <div className="text-sm font-medium text-slate-900">{activity.customer_name}</div>
                    <div className="text-xs text-slate-500">{activity.customer_code} | {activity.mobile_no}</div>
                    <div className="text-xs text-slate-500">{activity.route_name}</div>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600 capitalize">
                    {activity.activity_type.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600">{activity.assigned_to_name}</td>
                  <td className="py-3 px-4 text-sm text-slate-600 capitalize">
                    {activity.day_of_week || 'Any'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(activity.priority)}`}>
                      {activity.priority}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(activity.status)}`}>
                      {getStatusIcon(activity.status)}
                      {activity.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-2">
                      {activity.status === 'open' && (
                        <button
                          onClick={() => updateStatus(activity.id, 'in_progress')}
                          className="text-xs px-2 py-1 bg-orange-100 text-orange-700 rounded hover:bg-orange-200 transition"
                        >
                          Start
                        </button>
                      )}
                      {activity.status === 'in_progress' && (
                        <button
                          onClick={() => updateStatus(activity.id, 'closed')}
                          className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition"
                        >
                          Close
                        </button>
                      )}
                      <button
                        onClick={() => openModal(activity)}
                        className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition"
                      >
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredActivities.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p className="text-lg font-medium">No CRM activities found</p>
              <p className="text-sm mt-1">Create a new activity to get started</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-amazon-500 to-amazon-600 px-6 py-4 rounded-t-xl flex items-center justify-between">
              <h3 className="text-xl font-semibold text-white">
                {editingActivity ? 'Edit CRM Activity' : 'New CRM Activity'}
              </h3>
              <button onClick={closeModal} className="text-white hover:text-amazon-100">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="relative">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Customer * {editingActivity && '(Read Only)'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Type to search customer..."
                    disabled={!!editingActivity}
                    className={`w-full px-3 py-2 pr-10 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent outline-none ${editingActivity ? 'bg-slate-100 cursor-not-allowed' : ''}`}
                  />
                  <Search className="absolute right-3 top-2.5 w-5 h-5 text-slate-400" />
                </div>
                {customers.length > 0 && !editingActivity && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {customers.map(customer => (
                      <button
                        key={customer.id}
                        onClick={() => selectCustomer(customer)}
                        className="w-full px-3 py-2 text-left hover:bg-blue-50 transition"
                      >
                        <div className="font-medium text-slate-800">
                          {customer.customer_code} - {customer.customer_name}
                        </div>
                        <div className="text-sm text-slate-600">{customer.mobile_no}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Activity Type *
                  </label>
                  <select
                    value={formData.activity_type}
                    onChange={(e) => setFormData({ ...formData, activity_type: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                  >
                    {activityTypes.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Priority *
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Assign To *
                  </label>
                  <select
                    value={formData.assigned_to}
                    onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                  >
                    <option value="">Select User</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.full_name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Day of Week (Read Only)
                  </label>
                  <select
                    value={formData.day_of_week}
                    disabled
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 cursor-not-allowed"
                  >
                    {daysOfWeek.map(day => (
                      <option key={day.value} value={day.value}>{day.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Next Follow-up Date
                </label>
                <input
                  type="date"
                  value={formData.next_followup_date}
                  onChange={(e) => setFormData({ ...formData, next_followup_date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Notes *
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-transparent resize-none"
                  placeholder="Enter activity details..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSave}
                  disabled={saving || !selectedCustomer}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-amazon-500 text-white rounded-lg hover:bg-amazon-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-5 h-5" />
                  {saving ? 'Saving...' : 'Save Activity'}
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
