import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { ClipboardList, Calendar, Download, Search, User, MapPin } from 'lucide-react';
import { calculateDistance, formatDistance } from '../../utils/gps';

interface BeatPlanVisit {
  id: string;
  visit_date: string;
  customer_name: string;
  customer_code: string;
  check_in_time: string;
  sale_order_value: number;
  collection_amount: number;
  remarks: string;
  has_sale_order: boolean;
  has_collection: boolean;
  has_remarks: boolean;
  is_system_generated: boolean;
  customer_latitude: number | null;
  customer_longitude: number | null;
  transaction_latitude: number | null;
  transaction_longitude: number | null;
  distance_meters: number | null;
}

export default function BeatPlanReport() {
  const { user, isAdmin } = useAuth();
  const [visits, setVisits] = useState<BeatPlanVisit[]>([]);
  const [filteredVisits, setFilteredVisits] = useState<BeatPlanVisit[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [totalSales, setTotalSales] = useState(0);
  const [totalCollection, setTotalCollection] = useState(0);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setSelectedDate(today);
  }, []);

  useEffect(() => {
    if (selectedDate && user) {
      fetchVisits();
    }
  }, [selectedDate, user]);

  useEffect(() => {
    filterVisits();
    calculateTotals();
  }, [visits, searchTerm]);

  const fetchVisits = async () => {
    if (!user?.id || !selectedDate) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('beat_plan_visits_tbl')
        .select(`
          id,
          visit_date,
          check_in_time,
          sale_order_value,
          collection_amount,
          remarks,
          has_sale_order,
          has_collection,
          has_remarks,
          is_system_generated,
          transaction_latitude,
          transaction_longitude,
          customer_master_tbl (
            customer_code,
            customer_name,
            latitude,
            longitude
          )
        `)
        .eq('user_id', user.id)
        .eq('visit_date', selectedDate)
        .order('check_in_time', { ascending: true });

      if (error) throw error;

      const formattedVisits: BeatPlanVisit[] = data?.map((v: any) => {
        const custLat = v.customer_master_tbl?.latitude;
        const custLng = v.customer_master_tbl?.longitude;
        const transLat = v.transaction_latitude;
        const transLng = v.transaction_longitude;
        const distance = calculateDistance(custLat, custLng, transLat, transLng);

        return {
          id: v.id,
          visit_date: v.visit_date,
          customer_name: v.customer_master_tbl?.customer_name || 'Unknown',
          customer_code: v.customer_master_tbl?.customer_code || '',
          check_in_time: v.check_in_time,
          sale_order_value: v.sale_order_value || 0,
          collection_amount: v.collection_amount || 0,
          remarks: v.remarks || '',
          has_sale_order: v.has_sale_order,
          has_collection: v.has_collection,
          has_remarks: v.has_remarks,
          is_system_generated: v.is_system_generated || false,
          customer_latitude: custLat,
          customer_longitude: custLng,
          transaction_latitude: transLat,
          transaction_longitude: transLng,
          distance_meters: distance,
        };
      }) || [];

      setVisits(formattedVisits);
    } catch (error) {
      console.error('Error fetching visits:', error);
      alert('Error loading beat plan report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filterVisits = () => {
    if (!searchTerm) {
      setFilteredVisits(visits);
      return;
    }

    const search = searchTerm.toLowerCase();
    const filtered = visits.filter(
      (v) =>
        v.customer_name.toLowerCase().includes(search) ||
        v.customer_code.toLowerCase().includes(search) ||
        v.remarks.toLowerCase().includes(search)
    );
    setFilteredVisits(filtered);
  };

  const calculateTotals = () => {
    const sales = filteredVisits.reduce((sum, v) => sum + v.sale_order_value, 0);
    const collection = filteredVisits.reduce((sum, v) => sum + v.collection_amount, 0);
    setTotalSales(sales);
    setTotalCollection(collection);
  };

  const exportToCSV = () => {
    if (filteredVisits.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = ['Customer Code', 'Customer Name', 'Check-In Time', 'Sale Order Value', 'Collection Amount', 'Remarks'];
    const rows = filteredVisits.map(v => [
      v.customer_code,
      v.customer_name,
      new Date(v.check_in_time).toLocaleString(),
      v.sale_order_value.toFixed(2),
      v.collection_amount.toFixed(2),
      v.remarks || '-'
    ]);

    rows.push(['', '', 'TOTAL', totalSales.toFixed(2), totalCollection.toFixed(2), '']);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `beat-plan-report-${selectedDate}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-amazon-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amazon-100 rounded-xl flex items-center justify-center">
            <ClipboardList className="w-6 h-6 text-amazon-600" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Beat Plan Report</h1>
            <p className="text-gray-600 mt-1">Daily customer visit summary</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by customer, remarks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-amazon-500 outline-none text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-gray-500" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amazon-500 focus:border-amazon-500 outline-none text-sm font-medium"
              />
            </div>

            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 px-4 py-2 bg-amazon-500 text-white rounded-lg hover:bg-amazon-600 transition-colors text-sm font-semibold shadow-sm"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="p-4">
          {filteredVisits.length === 0 ? (
            <div className="text-center py-12">
              <ClipboardList className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-semibold text-gray-900">No visits recorded</p>
              <p className="text-sm text-gray-600 mt-1">No customer visits for the selected date</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                      <User className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-blue-600 font-medium">Total Visits</p>
                      <p className="text-2xl font-bold text-blue-900">{filteredVisits.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold">₹</span>
                    </div>
                    <div>
                      <p className="text-sm text-green-600 font-medium">Total Sales</p>
                      <p className="text-2xl font-bold text-green-900">₹{totalSales.toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold">₹</span>
                    </div>
                    <div>
                      <p className="text-sm text-orange-600 font-medium">Total Collection</p>
                      <p className="text-2xl font-bold text-orange-900">₹{totalCollection.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-6 text-xs font-semibold text-gray-700 uppercase tracking-wider">Customer</th>
                      <th className="text-left py-3 px-6 text-xs font-semibold text-gray-700 uppercase tracking-wider">Check-In Time</th>
                      <th className="text-right py-3 px-6 text-xs font-semibold text-gray-700 uppercase tracking-wider">Sale Order</th>
                      <th className="text-right py-3 px-6 text-xs font-semibold text-gray-700 uppercase tracking-wider">Collection</th>
                      <th className="text-left py-3 px-6 text-xs font-semibold text-gray-700 uppercase tracking-wider">Remarks</th>
                      {isAdmin() && (
                        <th className="text-center py-3 px-6 text-xs font-semibold text-gray-700 uppercase tracking-wider">Distance</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVisits.map((visit) => (
                      <tr key={visit.id} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                        <td className="py-4 px-6">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{visit.customer_name}</div>
                            <div className="text-xs text-gray-500 font-mono">{visit.customer_code}</div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-700">
                          {new Date(visit.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-4 px-6 text-sm text-right">
                          {visit.has_sale_order ? (
                            <span className="font-semibold text-green-700">₹{visit.sale_order_value.toLocaleString()}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-sm text-right">
                          {visit.has_collection ? (
                            <span className="font-semibold text-blue-700">₹{visit.collection_amount.toLocaleString()}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-700">
                          {visit.has_remarks ? (
                            <span className={`line-clamp-2 ${visit.is_system_generated ? 'italic text-gray-500' : ''}`}>{visit.remarks}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        {isAdmin() && (
                          <td className="py-4 px-6 text-sm text-center">
                            {visit.distance_meters !== null ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
                                <MapPin className="w-3 h-3" />
                                {formatDistance(visit.distance_meters)}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-amazon-50 border-t-2 border-amazon-500">
                    <tr>
                      <td colSpan={2} className="py-4 px-6 text-sm font-bold text-gray-900 uppercase">
                        TOTAL
                      </td>
                      <td className="py-4 px-6 text-sm font-bold text-right text-green-700">
                        ₹{totalSales.toLocaleString()}
                      </td>
                      <td className="py-4 px-6 text-sm font-bold text-right text-blue-700">
                        ₹{totalCollection.toLocaleString()}
                      </td>
                      <td className="py-4 px-6"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
