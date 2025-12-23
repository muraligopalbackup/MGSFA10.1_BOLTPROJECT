import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import {
  Users, Package, ShoppingCart, DollarSign, TrendingUp, Award,
  ArrowRight, Clock, CalendarCheck, Upload, FileText, MapPin,
  Activity, Sparkles, CheckCircle, AlertCircle, Tag
} from 'lucide-react';

interface Stats {
  customers: number;
  brands: number;
  products: number;
  orders: number;
  collections: number;
  schemes: number;
  todayOrders: number;
  pendingCollections: number;
  activeRoutes: number;
}

interface RecentActivity {
  id: string;
  type: string;
  description: string;
  time: string;
  status: 'success' | 'pending' | 'alert';
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    customers: 0,
    brands: 0,
    products: 0,
    orders: 0,
    collections: 0,
    schemes: 0,
    todayOrders: 0,
    pendingCollections: 0,
    activeRoutes: 0,
  });
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    fetchRecentActivities();
  }, []);

  const fetchStats = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [customers, brands, products, orders, collections, schemes, todayOrders, routes] = await Promise.all([
        supabase.from('customer_master_tbl').select('id', { count: 'exact', head: true }),
        supabase.from('brand_master_tbl').select('id', { count: 'exact', head: true }),
        supabase.from('product_master_tbl').select('id', { count: 'exact', head: true }),
        supabase.from('sale_order_header_tbl').select('id', { count: 'exact', head: true }),
        supabase.from('collection_detail_tbl').select('id', { count: 'exact', head: true }),
        supabase.from('scheme_master_tbl').select('id', { count: 'exact', head: true }),
        supabase.from('sale_order_header_tbl').select('id', { count: 'exact', head: true }).gte('order_date', today.toISOString()),
        supabase.from('route_master_tbl').select('id', { count: 'exact', head: true }).eq('is_active', true),
      ]);

      setStats({
        customers: customers.count || 0,
        brands: brands.count || 0,
        products: products.count || 0,
        orders: orders.count || 0,
        collections: collections.count || 0,
        schemes: schemes.count || 0,
        todayOrders: todayOrders.count || 0,
        pendingCollections: 0,
        activeRoutes: routes.count || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentActivities = async () => {
    try {
      const { data: orders } = await supabase
        .from('sale_order_header_tbl')
        .select('id, order_date, order_no')
        .order('order_date', { ascending: false })
        .limit(5);

      if (orders) {
        const activities: RecentActivity[] = orders.map(order => ({
          id: order.id,
          type: 'order',
          description: `Order ${order.order_no} created`,
          time: new Date(order.order_date).toLocaleString(),
          status: 'success',
        }));
        setRecentActivities(activities);
      }
    } catch (error) {
      console.error('Error fetching activities:', error);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const statCards = [
    {
      icon: Users,
      label: 'Total Customers',
      value: stats.customers,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
    },
    {
      icon: Package,
      label: 'Total Products',
      value: stats.products,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
    },
    {
      icon: ShoppingCart,
      label: 'Total Orders',
      value: stats.orders,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
    },
    {
      icon: Award,
      label: 'Active Brands',
      value: stats.brands,
      color: 'text-rose-600',
      bgColor: 'bg-rose-50',
      borderColor: 'border-rose-200',
    },
    {
      icon: Tag,
      label: 'Active Schemes',
      value: stats.schemes,
      color: 'text-violet-600',
      bgColor: 'bg-violet-50',
      borderColor: 'border-violet-200',
    },
  ];

  const insightCards = [
    {
      icon: Clock,
      label: "Today's Orders",
      value: stats.todayOrders,
      trend: '+12%',
      trendUp: true,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-50',
      borderColor: 'border-cyan-200',
    },
    {
      icon: MapPin,
      label: 'Active Routes',
      value: stats.activeRoutes,
      trend: '100%',
      trendUp: true,
      color: 'text-teal-600',
      bgColor: 'bg-teal-50',
      borderColor: 'border-teal-200',
    },
    {
      icon: DollarSign,
      label: 'Collections',
      value: stats.collections,
      trend: '+8%',
      trendUp: true,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
    },
  ];

  const quickActions = [
    { icon: ShoppingCart, label: 'Quick Order', path: '/quick-order', color: 'text-blue-600', bgColor: 'bg-blue-50' },
    { icon: Users, label: 'Add Customer', path: '/customer-upload', color: 'text-emerald-600', bgColor: 'bg-emerald-50' },
    { icon: FileText, label: 'Upload Invoice', path: '/invoice-upload', color: 'text-amber-600', bgColor: 'bg-amber-50' },
    { icon: CalendarCheck, label: "Today's Plan", path: '/today-plan', color: 'text-cyan-600', bgColor: 'bg-cyan-50' },
    { icon: Upload, label: 'Daily Stock', path: '/daily-stock-upload', color: 'text-teal-600', bgColor: 'bg-teal-50' },
    { icon: Activity, label: 'View Reports', path: '/reports', color: 'text-rose-600', bgColor: 'bg-rose-50' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-blue-600 to-cyan-500 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles className="w-8 h-8" />
          <h1 className="text-3xl font-bold">{getGreeting()}, {user?.full_name}!</h1>
        </div>
        <p className="text-blue-50 text-lg">Welcome back to your Sales Management Dashboard</p>
        <div className="mt-4 flex items-center gap-2 text-sm text-blue-100">
          <Clock className="w-4 h-4" />
          <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-600" />
          Key Metrics
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {statCards.map((card) => (
            <div
              key={card.label}
              className={`bg-white rounded-xl shadow-sm border ${card.borderColor} p-6 hover:shadow-md transition-all hover:-translate-y-1`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${card.bgColor} p-3 rounded-xl`}>
                  <card.icon className={`w-6 h-6 ${card.color}`} />
                </div>
              </div>
              <h3 className="text-3xl font-bold text-slate-800 mb-1">{card.value.toLocaleString()}</h3>
              <p className="text-sm text-slate-600 font-medium">{card.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-green-600" />
          Today's Insights
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {insightCards.map((card) => (
            <div
              key={card.label}
              className={`bg-white rounded-xl shadow-sm border ${card.borderColor} p-6 hover:shadow-md transition-all`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`${card.bgColor} p-3 rounded-xl`}>
                  <card.icon className={`w-5 h-5 ${card.color}`} />
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${card.trendUp ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {card.trend}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-1">{card.value.toLocaleString()}</h3>
              <p className="text-sm text-slate-600 font-medium">{card.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            Recent Activities
          </h2>
          {recentActivities.length > 0 ? (
            <div className="space-y-3">
              {recentActivities.slice(0, 5).map((activity) => (
                <div key={activity.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition">
                  {activity.status === 'success' && <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />}
                  {activity.status === 'pending' && <Clock className="w-5 h-5 text-amber-600 flex-shrink-0" />}
                  {activity.status === 'alert' && <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{activity.description}</p>
                    <p className="text-xs text-slate-500">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No recent activities</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-600" />
            Quick Actions
          </h2>
          <div className="space-y-2">
            {quickActions.map((action) => (
              <button
                key={action.path}
                onClick={() => navigate(action.path)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 ${action.bgColor} hover:shadow-md rounded-lg transition-all group`}
              >
                <div className="flex items-center gap-3">
                  <action.icon className={`w-5 h-5 ${action.color}`} />
                  <span className="text-sm font-medium text-slate-800">{action.label}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600 group-hover:translate-x-1 transition-all" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
