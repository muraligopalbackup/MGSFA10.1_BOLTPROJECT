import { ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  FileText,
  DollarSign,
  MapPin,
  Link2,
  UserCog,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  FolderOpen,
  Receipt,
  PieChart,
  ShieldCheck,
  Upload,
  Clock,
  Warehouse,
  Activity,
  Award,
  AlertCircle,
  CalendarCheck,
  ClipboardList,
  UserCheck,
  ListChecks,
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

interface MenuItem {
  icon: any;
  label: string;
  path: string;
}

interface MenuGroup {
  icon: any;
  label: string;
  items: MenuItem[];
}

export default function Layout({ children }: LayoutProps) {
  const { user, logout, isAdmin, isCustomer, isBackendUser } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>('Dashboard');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const masterItems: MenuItem[] = [
    { icon: Users, label: 'Customers', path: '/customers' },
    { icon: Package, label: 'Products', path: '/products' },
    { icon: MapPin, label: 'Routes', path: '/routes' },
    { icon: Link2, label: 'Route-Customer Map', path: '/route-customer-mapping' },
    { icon: UserCog, label: 'Route-User Map', path: '/route-user-mapping' },
  ];

  const transactionItems: MenuItem[] = [
    { icon: ShoppingCart, label: 'Sale Order', path: '/orders' },
    { icon: ShoppingCart, label: 'Quick Order', path: '/quick-order' },
    { icon: Upload, label: 'Upload Invoice', path: '/invoice-upload' },
    { icon: DollarSign, label: 'Collections', path: '/collections' },
  ];

  const salesReportItems: MenuItem[] = [
    { icon: FileText, label: 'Sale Orders', path: '/sale-order-report' },
    { icon: Receipt, label: 'Sales Invoices', path: '/sales-invoice-report' },
    { icon: MapPin, label: 'Route-Wise Sales', path: '/route-wise-sales' },
    { icon: Users, label: 'Field Staff Sales', path: '/field-staff-sales' },
  ];

  const analyticsItems: MenuItem[] = [
    { icon: Award, label: 'Brand Insights', path: '/brand-wise-insights' },
    { icon: Award, label: 'Brand-Route Insights', path: '/brand-route-insights' },
    { icon: MapPin, label: 'Route-Brand Insights', path: '/route-brand-insights' },
    { icon: MapPin, label: 'Lube Insights', path: '/route-brand-customer-drilldown' },
    { icon: Activity, label: 'Purchase Pattern', path: '/customer-purchase-pattern' },
    { icon: Users, label: 'Party Drill Down', path: '/party-wise-drilldown' },
    { icon: Clock, label: 'Age-Wise Outstanding', path: '/age-wise-outstanding' },
    { icon: DollarSign, label: 'Collection Report', path: '/collection-report' },
  ];

  const inventoryItems: MenuItem[] = [
    { icon: Upload, label: 'Stock Upload', path: '/daily-stock-upload' },
    { icon: Warehouse, label: 'Stock Report', path: '/daily-stock-report' },
  ];

  const beatPlanItems: MenuItem[] = [
    { icon: CalendarCheck, label: "Today's Plan", path: '/today-plan' },
    { icon: ClipboardList, label: 'Beat Plan Report', path: '/beat-plan-report' },
  ];

  const crmItems: MenuItem[] = [
    { icon: UserCheck, label: 'Manage Activities', path: '/crm-activities' },
    { icon: ListChecks, label: 'Activity History', path: '/crm-activity-list' },
  ];

  const adminItems: MenuItem[] = [
    { icon: Settings, label: 'System Settings', path: '/admin' },
    { icon: DollarSign, label: 'Price Management', path: '/price-setup' },
    { icon: AlertCircle, label: 'Error Logs', path: '/upload-errors' },
  ];

  let menuGroups: MenuGroup[] = [];

  if (isCustomer()) {
    menuGroups = [
      { icon: LayoutDashboard, label: 'Dashboard', items: [{ icon: LayoutDashboard, label: 'Overview', path: '/dashboard' }] },
      { icon: FileText, label: 'Transactions', items: transactionItems },
      { icon: BarChart3, label: 'Reports', items: [...salesReportItems, ...analyticsItems] },
    ];
  } else if (isBackendUser()) {
    menuGroups = [
      { icon: LayoutDashboard, label: 'Dashboard', items: [{ icon: LayoutDashboard, label: 'Overview', path: '/dashboard' }] },
      { icon: FolderOpen, label: 'Master', items: masterItems },
      { icon: FileText, label: 'Transactions', items: transactionItems },
      { icon: CalendarCheck, label: 'Beat Planning', items: beatPlanItems },
      { icon: UserCheck, label: 'CRM', items: crmItems },
      { icon: Warehouse, label: 'Inventory', items: inventoryItems },
      { icon: BarChart3, label: 'Sales Reports', items: salesReportItems },
      { icon: PieChart, label: 'Analytics', items: analyticsItems },
    ];
  } else {
    menuGroups = [
      { icon: LayoutDashboard, label: 'Dashboard', items: [{ icon: LayoutDashboard, label: 'Overview', path: '/dashboard' }] },
      { icon: FolderOpen, label: 'Master', items: masterItems },
      { icon: FileText, label: 'Transactions', items: transactionItems },
      { icon: CalendarCheck, label: 'Beat Planning', items: beatPlanItems },
      { icon: UserCheck, label: 'CRM', items: crmItems },
      { icon: Warehouse, label: 'Inventory', items: inventoryItems },
      { icon: BarChart3, label: 'Sales Reports', items: salesReportItems },
      { icon: PieChart, label: 'Analytics', items: analyticsItems },
    ];

    if (isAdmin()) {
      menuGroups.push({ icon: ShieldCheck, label: 'Administration', items: adminItems });
    }
  }

  const toggleGroup = (groupLabel: string) => {
    setExpandedGroup(expandedGroup === groupLabel ? null : groupLabel);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <nav className="bg-white shadow-md border-b border-slate-200 fixed w-full top-0 z-50">
        <div className="px-4 lg:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-slate-100 rounded-lg transition"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2">
              <div className="bg-gradient-to-br from-blue-600 to-cyan-500 p-2 rounded-lg">
                <LayoutDashboard className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
                Sales Management
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">{user?.full_name}</p>
              <p className="text-xs text-slate-500 capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-all hover:scale-110"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      <div className="flex pt-16">
        <aside
          className={`
            fixed lg:static inset-y-0 left-0 pt-16 lg:pt-0 z-40
            w-72 bg-white border-r border-slate-200 shadow-lg transition-transform duration-300
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          <nav className="p-3 space-y-1 h-full overflow-y-auto">
            {menuGroups.map((group, index) => (
              <div key={group.label} className={index > 0 ? 'mt-2' : ''}>
                <button
                  onClick={() => toggleGroup(group.label)}
                  className={`
                    w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl transition-all
                    ${expandedGroup === group.label
                      ? 'bg-gradient-to-r from-blue-50 to-cyan-50 text-blue-700 font-semibold shadow-sm'
                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <group.icon className={`w-5 h-5 ${expandedGroup === group.label ? 'text-blue-600' : 'text-slate-500'}`} />
                    <span className="text-sm">{group.label}</span>
                  </div>
                  <span className={`transform transition-transform text-xs ${expandedGroup === group.label ? 'rotate-90' : ''}`}>
                    ›
                  </span>
                </button>

                {expandedGroup === group.label && (
                  <div className="mt-1 ml-2 space-y-0.5 animate-in slide-in-from-top-2 duration-200">
                    {group.items.map((item) => (
                      <button
                        key={item.path}
                        onClick={() => {
                          navigate(item.path);
                          setSidebarOpen(false);
                        }}
                        className={`
                          w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all text-sm
                          ${window.location.pathname === item.path
                            ? 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-700 font-semibold shadow-sm border-l-2 border-blue-600'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800 hover:translate-x-1'
                          }
                        `}
                      >
                        <item.icon className="w-4 h-4 flex-shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </aside>

        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 lg:hidden z-30 pt-16 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <main className="flex-1 p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
