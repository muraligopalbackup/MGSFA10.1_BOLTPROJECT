import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, MapPin, ShoppingCart, DollarSign, MessageSquare, Clock, CheckCircle, AlertCircle, Eye, Headphones } from 'lucide-react';

interface Customer {
  id: string;
  customer_code: string;
  customer_name: string;
  mobile_no: string;
  route_id: string;
  route_name: string;
  visit_status?: 'pending' | 'completed' | 'partial';
  has_sale_order: boolean;
  has_collection: boolean;
  has_remarks: boolean;
  check_in_time?: string;
  outstanding_balance: number;
  has_pending_crm: boolean;
  crm_activity_count: number;
}

export default function TodayPlan() {
  const { user } = useAuth();
  const [selectedDay, setSelectedDay] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [showRemarkModal, setShowRemarkModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [remark, setRemark] = useState('');
  const [savingRemark, setSavingRemark] = useState(false);

  const days = [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' },
  ];

  useEffect(() => {
    const today = new Date();
    const dayIndex = today.getDay();
    const dayMap = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    setSelectedDay(dayMap[dayIndex]);
  }, []);

  useEffect(() => {
    if (selectedDay && user) {
      fetchCustomers();
    }
  }, [selectedDay, user]);

  const fetchCustomers = async () => {
    if (!user?.id || !selectedDay) return;

    setLoading(true);
    try {
      const { data: routeMappings, error: routeError } = await supabase
        .from('user_route_mapping_tbl')
        .select('route_id')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .eq(selectedDay, true);

      if (routeError) throw routeError;

      if (!routeMappings || routeMappings.length === 0) {
        setCustomers([]);
        setLoading(false);
        return;
      }

      const routeIds = routeMappings.map((rm: any) => rm.route_id);

      const { data: customerMappings, error: custError } = await supabase
        .from('route_customer_mapping_tbl')
        .select(`
          customer_id,
          route_id,
          customer_master_tbl (
            id,
            customer_code,
            customer_name,
            mobile_no
          ),
          route_master_tbl (
            id,
            route_name
          )
        `)
        .in('route_id', routeIds)
        .eq('is_active', true);

      if (custError) throw custError;

      const today = new Date().toISOString().split('T')[0];

      const { data: visits } = await supabase
        .from('beat_plan_visits_tbl')
        .select('*')
        .eq('user_id', user.id)
        .eq('visit_date', today);

      const visitMap = new Map(visits?.map(v => [v.customer_id, v]) || []);

      const customerIds = customerMappings?.map((cm: any) => cm.customer_id) || [];

      const { data: outstandingData } = await supabase
        .from('age_wise_outstanding_tbl')
        .select('customer_id, balance')
        .in('customer_id', customerIds);

      const { data: crmData } = await supabase
        .from('crm_activity_tbl')
        .select('customer_id, status')
        .in('customer_id', customerIds)
        .eq('assigned_to', user.id)
        .in('status', ['open', 'in_progress']);

      const outstandingMap = new Map<string, number>();
      outstandingData?.forEach((row: any) => {
        const existing = outstandingMap.get(row.customer_id) || 0;
        outstandingMap.set(row.customer_id, existing + (row.balance || 0));
      });

      const crmMap = new Map<string, number>();
      crmData?.forEach((row: any) => {
        const existing = crmMap.get(row.customer_id) || 0;
        crmMap.set(row.customer_id, existing + 1);
      });

      const formattedCustomers: Customer[] = customerMappings?.map((cm: any) => {
        const visit = visitMap.get(cm.customer_id);
        return {
          id: cm.customer_master_tbl.id,
          customer_code: cm.customer_master_tbl.customer_code,
          customer_name: cm.customer_master_tbl.customer_name,
          mobile_no: cm.customer_master_tbl.mobile_no,
          route_id: cm.route_id,
          route_name: cm.route_master_tbl?.route_name || '',
          has_sale_order: visit?.has_sale_order || false,
          has_collection: visit?.has_collection || false,
          has_remarks: visit?.has_remarks || false,
          check_in_time: visit?.check_in_time,
          outstanding_balance: outstandingMap.get(cm.customer_id) || 0,
          has_pending_crm: (crmMap.get(cm.customer_id) || 0) > 0,
          crm_activity_count: crmMap.get(cm.customer_id) || 0,
          visit_status: visit
            ? (visit.has_sale_order || visit.has_collection || visit.has_remarks)
              ? 'completed'
              : 'partial'
            : 'pending'
        };
      }) || [];

      setCustomers(formattedCustomers);
    } catch (error) {
      console.error('Error fetching customers:', error);
      alert('Error loading customers. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getGPSLocation = (): Promise<{ latitude: number; longitude: number } | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.error('GPS Error:', error);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  const handleCheckIn = async (customer: Customer) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const gpsLocation = await getGPSLocation();

      const { error } = await supabase
        .from('beat_plan_visits_tbl')
        .upsert({
          visit_date: today,
          user_id: user?.id,
          customer_id: customer.id,
          route_id: customer.route_id,
          check_in_time: new Date().toISOString(),
          transaction_latitude: gpsLocation?.latitude,
          transaction_longitude: gpsLocation?.longitude,
        }, {
          onConflict: 'visit_date,user_id,customer_id'
        });

      if (error) throw error;

      await fetchCustomers();
      alert('Check-in successful!');
    } catch (error) {
      console.error('Error checking in:', error);
      alert('Error checking in. Please try again.');
    }
  };

  const handleMarkVisit = async (customer: Customer) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const currentTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
      const gpsLocation = await getGPSLocation();

      const systemRemark = `Visited the shop at ${currentTime}`;

      const { error } = await supabase
        .from('beat_plan_visits_tbl')
        .upsert({
          visit_date: today,
          user_id: user?.id,
          customer_id: customer.id,
          route_id: customer.route_id,
          check_in_time: new Date().toISOString(),
          remarks: systemRemark,
          has_remarks: true,
          is_system_generated: true,
          transaction_latitude: gpsLocation?.latitude,
          transaction_longitude: gpsLocation?.longitude,
        }, {
          onConflict: 'visit_date,user_id,customer_id'
        });

      if (error) throw error;

      await fetchCustomers();
      alert('Visit marked successfully!');
    } catch (error) {
      console.error('Error marking visit:', error);
      alert('Error marking visit. Please try again.');
    }
  };

  const handleSaleOrder = async (customer: Customer) => {
    const gpsLocation = await getGPSLocation();
    const params = new URLSearchParams({
      customer_id: customer.id,
      customer_name: customer.customer_name,
      route_id: customer.route_id,
      from_beat_plan: 'true',
    });

    if (gpsLocation) {
      params.append('gps_lat', gpsLocation.latitude.toString());
      params.append('gps_lng', gpsLocation.longitude.toString());
    }

    window.location.href = `/orders?${params.toString()}`;
  };

  const handleCollection = async (customer: Customer) => {
    const gpsLocation = await getGPSLocation();
    const params = new URLSearchParams({
      customer_id: customer.id,
      customer_name: customer.customer_name,
      route_id: customer.route_id,
      from_beat_plan: 'true',
    });

    if (gpsLocation) {
      params.append('gps_lat', gpsLocation.latitude.toString());
      params.append('gps_lng', gpsLocation.longitude.toString());
    }

    window.location.href = `/collections?${params.toString()}`;
  };

  const handleCRMActivity = (customer: Customer) => {
    window.location.href = `/crm?customer_id=${customer.id}&customer_name=${encodeURIComponent(customer.customer_name)}&route_id=${customer.route_id}`;
  };

  const openRemarkModal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setRemark('');
    setShowRemarkModal(true);
  };

  const handleSaveRemark = async () => {
    if (!selectedCustomer || !remark.trim()) {
      alert('Please enter a remark');
      return;
    }

    setSavingRemark(true);
    try {
      const today = new Date().toISOString().split('T')[0];

      const { error } = await supabase
        .from('beat_plan_visits_tbl')
        .upsert({
          visit_date: today,
          user_id: user?.id,
          customer_id: selectedCustomer.id,
          route_id: selectedCustomer.route_id,
          remarks: remark,
          has_remarks: true,
          check_in_time: new Date().toISOString(),
        }, {
          onConflict: 'visit_date,user_id,customer_id'
        });

      if (error) throw error;

      setShowRemarkModal(false);
      await fetchCustomers();
      alert('Remark saved successfully!');
    } catch (error) {
      console.error('Error saving remark:', error);
      alert('Error saving remark. Please try again.');
    } finally {
      setSavingRemark(false);
    }
  };

  const getVisitStatusColor = (status?: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'partial': return 'bg-yellow-100 text-yellow-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getVisitStatusText = (status?: string) => {
    switch (status) {
      case 'completed': return 'Completed';
      case 'partial': return 'In Progress';
      default: return 'Pending';
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amazon-100 rounded-xl flex items-center justify-center">
            <Calendar className="w-6 h-6 text-amazon-600" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Today's Beat Plan</h1>
            <p className="text-gray-600 mt-1">Manage your daily customer visits</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
        <div className="p-6 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <label className="text-sm font-semibold text-gray-700 whitespace-nowrap">Select Day:</label>
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="flex-1 max-w-xs px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-amazon-500 outline-none text-sm font-medium"
            >
              {days.map(day => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-amazon-500 border-t-transparent"></div>
          </div>
        ) : customers.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-lg font-semibold text-gray-900">No customers assigned</p>
            <p className="text-sm text-gray-600 mt-1">No customers are scheduled for {days.find(d => d.value === selectedDay)?.label}</p>
          </div>
        ) : (
          <div className="p-6">
            <div className="grid gap-4">
              {customers.map((customer) => (
                <div
                  key={customer.id}
                  className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-all"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">{customer.customer_name}</h3>
                          <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                            <span className="font-mono">{customer.customer_code}</span>
                            <span>📱 {customer.mobile_no}</span>
                          </div>
                        </div>
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getVisitStatusColor(customer.visit_status)}`}>
                          {getVisitStatusText(customer.visit_status)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                        <MapPin className="w-4 h-4" />
                        <span>{customer.route_name}</span>
                        {customer.check_in_time && (
                          <>
                            <Clock className="w-4 h-4 ml-2" />
                            <span>{new Date(customer.check_in_time).toLocaleTimeString()}</span>
                          </>
                        )}
                      </div>

                      {customer.outstanding_balance > 0 && (
                        <div className="mb-3 px-3 py-2 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-red-700">Total Outstanding:</span>
                            <span className="text-sm font-bold text-red-900">₹{customer.outstanding_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {customer.has_sale_order && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Sale Order
                          </span>
                        )}
                        {customer.has_collection && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Collection
                          </span>
                        )}
                        {customer.has_remarks && (
                          <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Remarks
                          </span>
                        )}
                        {customer.has_pending_crm && (
                          <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded flex items-center gap-1 animate-pulse">
                            <AlertCircle className="w-3 h-3" />
                            CRM Pending ({customer.crm_activity_count})
                          </span>
                        )}
                        {!customer.has_sale_order && !customer.has_collection && !customer.has_remarks && !customer.has_pending_crm && (
                          <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            Action Required
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap lg:flex-col gap-2 lg:min-w-[180px]">
                      {!customer.check_in_time && (
                        <button
                          onClick={() => handleCheckIn(customer)}
                          className="flex-1 lg:w-full flex items-center justify-center gap-2 px-4 py-2 bg-amazon-500 text-white rounded-lg hover:bg-amazon-600 transition-colors text-sm font-semibold"
                        >
                          <Clock className="w-4 h-4" />
                          Check In
                        </button>
                      )}

                      <button
                        onClick={() => handleSaleOrder(customer)}
                        disabled={!customer.check_in_time}
                        className="flex-1 lg:w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        Sale Order
                      </button>

                      <button
                        onClick={() => handleCollection(customer)}
                        disabled={!customer.check_in_time}
                        className="flex-1 lg:w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <DollarSign className="w-4 h-4" />
                        Collection
                      </button>

                      <button
                        onClick={() => handleMarkVisit(customer)}
                        disabled={!customer.check_in_time}
                        className="flex-1 lg:w-full flex items-center justify-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Eye className="w-4 h-4" />
                        Mark Visit
                      </button>

                      <button
                        onClick={() => openRemarkModal(customer)}
                        disabled={!customer.check_in_time}
                        className="flex-1 lg:w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <MessageSquare className="w-4 h-4" />
                        Remarks
                      </button>

                      <button
                        onClick={() => handleCRMActivity(customer)}
                        disabled={!customer.check_in_time}
                        className={`flex-1 lg:w-full flex items-center justify-center gap-2 px-4 py-2 ${customer.has_pending_crm ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-pink-500 hover:bg-pink-600'} text-white rounded-lg transition-colors text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        <Headphones className="w-4 h-4" />
                        CRM Activity
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showRemarkModal && selectedCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full">
            <div className="bg-gradient-to-r from-amazon-500 to-amazon-600 px-6 py-4 rounded-t-xl">
              <h3 className="text-xl font-semibold text-white">Add Remark</h3>
              <p className="text-sm text-amazon-100 mt-1">{selectedCustomer.customer_name}</p>
            </div>

            <div className="p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Remark / Notes *</label>
              <textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                rows={5}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-amazon-500 outline-none text-sm resize-none"
                placeholder="Enter visit remarks, customer feedback, or notes..."
                required
              />

              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleSaveRemark}
                  disabled={savingRemark || !remark.trim()}
                  className="flex-1 px-4 py-3 bg-amazon-500 text-white rounded-lg hover:bg-amazon-600 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingRemark ? 'Saving...' : 'Save Remark'}
                </button>
                <button
                  onClick={() => setShowRemarkModal(false)}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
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
