import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import {
  MapPin, Clock, Activity, Navigation, RefreshCw,
  User, AlertCircle, CheckCircle, ExternalLink
} from 'lucide-react';

interface TrackedUser {
  id: string;
  full_name: string;
  mobile_no: string;
  email: string;
  role: string;
  is_active: boolean;
  last_login_at: string | null;
  last_activity_at: string | null;
  current_latitude: number | null;
  current_longitude: number | null;
  location_updated_at: string | null;
}

export default function UserTracking() {
  const [users, setUsers] = useState<TrackedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchUsers();
    const interval = setInterval(fetchUsers, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchUsers = async () => {
    if (users.length > 0) {
      setRefreshing(true);
    }

    try {
      const { data, error } = await supabase
        .from('user_master_tbl')
        .select('id, full_name, mobile_no, email, role, is_active, last_login_at, last_activity_at, current_latitude, current_longitude, location_updated_at')
        .eq('role', 'field_staff')
        .order('last_activity_at', { ascending: false, nullsFirst: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return 'Never';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getActivityStatus = (lastActivity: string | null) => {
    if (!lastActivity) return { status: 'inactive', label: 'No Activity', color: 'bg-slate-100 text-slate-600' };

    const diffMs = new Date().getTime() - new Date(lastActivity).getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 5) return { status: 'online', label: 'Online', color: 'bg-green-100 text-green-700' };
    if (diffMins < 30) return { status: 'active', label: 'Recently Active', color: 'bg-blue-100 text-blue-700' };
    if (diffMins < 120) return { status: 'idle', label: 'Idle', color: 'bg-yellow-100 text-yellow-700' };
    return { status: 'inactive', label: 'Inactive', color: 'bg-slate-100 text-slate-600' };
  };

  const openInMaps = (lat: number, lon: number) => {
    const url = `https://www.google.com/maps?q=${lat},${lon}&ll=${lat},${lon}&z=15`;
    window.open(url, '_blank');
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
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Field Staff Tracking</h1>
          <p className="text-slate-600">Monitor field staff location and activity in real-time</p>
        </div>
        <button
          onClick={fetchUsers}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <span className="text-2xl font-bold text-green-700">
              {users.filter(u => getActivityStatus(u.last_activity_at).status === 'online').length}
            </span>
          </div>
          <p className="text-sm font-medium text-green-700">Online Now</p>
          <p className="text-xs text-green-600 mt-1">Active in last 5 min</p>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Activity className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-2xl font-bold text-blue-700">
              {users.filter(u => getActivityStatus(u.last_activity_at).status === 'active').length}
            </span>
          </div>
          <p className="text-sm font-medium text-blue-700">Recently Active</p>
          <p className="text-xs text-blue-600 mt-1">Active in last 30 min</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-xl p-6 border border-yellow-200">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <span className="text-2xl font-bold text-yellow-700">
              {users.filter(u => getActivityStatus(u.last_activity_at).status === 'idle').length}
            </span>
          </div>
          <p className="text-sm font-medium text-yellow-700">Idle</p>
          <p className="text-xs text-yellow-600 mt-1">Inactive for 30+ min</p>
        </div>

        <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-slate-100 rounded-lg">
              <User className="w-5 h-5 text-slate-600" />
            </div>
            <span className="text-2xl font-bold text-slate-700">
              {users.length}
            </span>
          </div>
          <p className="text-sm font-medium text-slate-700">Total Staff</p>
          <p className="text-xs text-slate-600 mt-1">All field staff</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Staff Member</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Last Login</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Last Activity</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Location Updated</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Current Location</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-slate-700">Account</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500">
                    <User className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-lg font-medium">No field staff found</p>
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const activityStatus = getActivityStatus(user.last_activity_at);
                  const hasLocation = user.current_latitude && user.current_longitude;

                  return (
                    <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-4 px-4">
                        <div>
                          <div className="font-semibold text-slate-800">{user.full_name}</div>
                          <div className="text-sm text-slate-600">{user.mobile_no}</div>
                          {user.email && (
                            <div className="text-xs text-slate-500 mt-1">{user.email}</div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-full ${activityStatus.color}`}>
                          {activityStatus.status === 'online' && <Activity className="w-3 h-3" />}
                          {activityStatus.status === 'active' && <Clock className="w-3 h-3" />}
                          {activityStatus.status === 'idle' && <AlertCircle className="w-3 h-3" />}
                          {activityStatus.label}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Clock className="w-4 h-4 text-slate-400" />
                          {formatDateTime(user.last_login_at)}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Activity className="w-4 h-4 text-slate-400" />
                          {formatDateTime(user.last_activity_at)}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        {hasLocation ? (
                          <div className="flex items-center gap-2 text-sm text-slate-700">
                            <MapPin className="w-4 h-4 text-slate-400" />
                            {formatDateTime(user.location_updated_at)}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-sm text-slate-400">
                            <MapPin className="w-4 h-4" />
                            No location
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        {hasLocation ? (
                          <button
                            onClick={() => openInMaps(user.current_latitude!, user.current_longitude!)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition"
                          >
                            <Navigation className="w-3 h-3" />
                            View on Map
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-500 text-xs font-medium rounded-lg">
                            <MapPin className="w-3 h-3" />
                            No GPS Data
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        {user.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                            <CheckCircle className="w-3 h-3" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                            <AlertCircle className="w-3 h-3" />
                            Inactive
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <AlertCircle className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-blue-900 mb-1">How Location Tracking Works</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Location is automatically captured when field staff create orders, invoices, or collections</li>
              <li>• GPS coordinates are stored only with user consent during app usage</li>
              <li>• Click "View on Map" to see the staff member's last known location in Google Maps</li>
              <li>• Activity status updates every 30 seconds automatically</li>
              <li>• Online = Active in last 5 minutes, Recently Active = Last 30 minutes, Idle = 30+ minutes</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
