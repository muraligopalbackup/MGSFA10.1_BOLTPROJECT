# Sales Management System - UI Screens Inventory

## 📱 Complete UI Screen Reference Guide

This document provides a comprehensive inventory of all UI screens, their routes, source files, and functionality for migrating to another bolt.new application.

---

## 🎯 Quick Reference Table

| # | Screen Name | Route | Source File | Access Level | Category |
|---|-------------|-------|-------------|--------------|----------|
| 1 | Login | `/login` | `src/components/auth/Login.tsx` | Public | Auth |
| 2 | Dashboard | `/dashboard` | `src/components/shared/Dashboard.tsx` | Protected | Core |
| 3 | Admin Panel | `/admin` | `src/components/admin/AdminPanel.tsx` | Admin Only | Admin |
| 4 | Customer List | `/customers` | `src/components/crm/CustomerList.tsx` | Protected | CRM |
| 5 | Customer Upload | `/customer-upload` | `src/components/crm/CustomerUpload.tsx` | Protected | CRM |
| 6 | CRM Activity Manager | `/crm-activities` | `src/components/crm/CRMActivityManager.tsx` | Protected | CRM |
| 7 | CRM Activity List | `/crm-activity-list` | `src/components/crm/CRMActivityList.tsx` | Protected | CRM |
| 8 | Product List | `/products` | `src/components/products/ProductList.tsx` | Protected | Products |
| 9 | Order List | `/orders` | `src/components/orders/OrderList.tsx` | Protected | Orders |
| 10 | Quick Order | `/quick-order` | `src/components/orders/QuickOrder.tsx` | Protected | Orders |
| 11 | Invoice List | `/invoices` | `src/components/invoices/InvoiceList.tsx` | Protected | Invoices |
| 12 | Invoice Upload | `/invoice-upload` | `src/components/invoices/InvoiceUpload.tsx` | Protected | Invoices |
| 13 | Collection List | `/collections` | `src/components/collections/CollectionList.tsx` | Protected | Collections |
| 14 | Collection Report | `/collection-report` | `src/components/reports/CollectionReport.tsx` | Protected | Reports |
| 15 | Route Master | `/routes` | `src/components/routes/RouteMaster.tsx` | Protected | Routes |
| 16 | Route Customer Mapping | `/route-customer-mapping` | `src/components/routes/RouteCustomerMapping.tsx` | Protected | Routes |
| 17 | Route User Mapping | `/route-user-mapping` | `src/components/routes/RouteUserMapping.tsx` | Protected | Routes |
| 18 | Today's Beat Plan | `/today-plan` | `src/components/beatplan/TodayPlan.tsx` | Protected | Beat Plan |
| 19 | Beat Plan Report | `/beat-plan-report` | `src/components/beatplan/BeatPlanReport.tsx` | Protected | Beat Plan |
| 20 | Daily Stock Upload | `/daily-stock-upload` | `src/components/inventory/DailyStockUpload.tsx` | Protected | Inventory |
| 21 | Daily Stock Report | `/daily-stock-report` | `src/components/inventory/DailyStockReport.tsx` | Protected | Inventory |
| 22 | Price Setup | `/price-setup` | `src/components/pricing/PriceSetup.tsx` | Admin Only | Pricing |
| 23 | Reports Dashboard | `/reports` | `src/components/reports/ReportsDashboard.tsx` | Protected | Reports |
| 24 | Sale Order Report | `/sale-order-report` | `src/components/reports/SaleOrderReport.tsx` | Protected | Reports |
| 25 | Sales Invoice Report | `/sales-invoice-report` | `src/components/reports/SalesInvoiceReport.tsx` | Protected | Reports |
| 26 | Age Wise Outstanding | `/age-wise-outstanding` | `src/components/reports/AgeWiseOutstanding.tsx` | Protected | Reports |
| 27 | Route Wise Sales | `/route-wise-sales` | `src/components/reports/RouteWiseSales.tsx` | Protected | Reports |
| 28 | Field Staff Sales | `/field-staff-sales` | `src/components/reports/FieldStaffSales.tsx` | Protected | Reports |
| 29 | Brand Wise Insights | `/brand-wise-insights` | `src/components/reports/BrandWiseInsights.tsx` | Protected | Reports |
| 30 | Customer Purchase Pattern | `/customer-purchase-pattern` | `src/components/reports/CustomerPurchasePattern.tsx` | Protected | Reports |
| 31 | Party Wise Drilldown | `/party-wise-drilldown` | `src/components/reports/PartyWiseDrillDown.tsx` | Protected | Reports |
| 32 | Brand-Route Insights | `/brand-route-insights` | `src/components/reports/BrandRouteInsights.tsx` | Protected | Reports |
| 33 | Route-Brand Insights | `/route-brand-insights` | `src/components/reports/RouteBrandInsights.tsx` | Protected | Reports |
| 34 | Upload Error Log | `/upload-errors` | `src/components/shared/UploadErrorLog.tsx` | Protected | Utilities |

---

## 📂 Detailed Screen Descriptions

### 🔐 Authentication Module

#### 1. Login Screen
- **Route:** `/login`
- **File:** `src/components/auth/Login.tsx`
- **Access:** Public
- **Features:**
  - Email/password authentication via Supabase
  - Remember me functionality
  - Auto-redirect to dashboard on success
  - Form validation
- **Dependencies:**
  - `src/contexts/AuthContext.tsx`
  - `src/lib/supabase.ts`

---

### 🏠 Core Screens

#### 2. Dashboard
- **Route:** `/dashboard` (default landing page)
- **File:** `src/components/shared/Dashboard.tsx`
- **Access:** Protected (authenticated users)
- **Features:**
  - Quick stats and KPIs
  - Navigation cards to all modules
  - User-specific data display
  - Real-time data from Supabase
- **Dependencies:**
  - `src/contexts/AuthContext.tsx`
  - `src/lib/supabase.ts`

#### 3. Layout (Wrapper Component)
- **File:** `src/components/shared/Layout.tsx`
- **Purpose:** Main layout wrapper with navigation
- **Features:**
  - Responsive sidebar navigation
  - Header with user profile
  - Logout functionality
  - Mobile-friendly menu

---

### 👥 Admin Module (Admin Access Only)

#### 4. Admin Panel
- **Route:** `/admin`
- **File:** `src/components/admin/AdminPanel.tsx`
- **Access:** Admin Only
- **Features:**
  - Tab-based interface for different admin functions
  - User management
  - Company management
  - Branch management
  - Brand management
  - Price list management
  - Scheme management
  - User tracking
- **Sub-components:**
  - `src/components/admin/UserManagement.tsx`
  - `src/components/admin/CompanyManagement.tsx`
  - `src/components/admin/BranchManagement.tsx`
  - `src/components/admin/BrandManagement.tsx`
  - `src/components/admin/PriceListManagement.tsx`
  - `src/components/admin/SchemeManagement.tsx`
  - `src/components/admin/UserTracking.tsx`

---

### 🤝 CRM Module

#### 5. Customer List
- **Route:** `/customers`
- **File:** `src/components/crm/CustomerList.tsx`
- **Features:**
  - Searchable customer database
  - Sortable columns
  - Customer details view
  - Add/edit customer functionality
  - GPS location tracking
  - Customer images support
  - Export to CSV/Excel
  - Print functionality

#### 6. Customer Upload
- **Route:** `/customer-upload`
- **File:** `src/components/crm/CustomerUpload.tsx`
- **Features:**
  - Bulk customer upload via CSV
  - Template download
  - Data validation
  - Error logging
  - Progress tracking
  - Preview before upload

#### 7. CRM Activity Manager
- **Route:** `/crm-activities`
- **File:** `src/components/crm/CRMActivityManager.tsx`
- **Features:**
  - Create customer activities
  - Activity type selection (Call, Meeting, Follow-up, etc.)
  - Date/time scheduling
  - Notes and descriptions
  - Status tracking
  - GPS location capture

#### 8. CRM Activity List
- **Route:** `/crm-activity-list`
- **File:** `src/components/crm/CRMActivityList.tsx`
- **Features:**
  - View all CRM activities
  - Filter by status, date, type
  - Activity history tracking
  - Edit/delete activities
  - Export functionality

---

### 📦 Product Module

#### 9. Product List
- **Route:** `/products`
- **File:** `src/components/products/ProductList.tsx`
- **Features:**
  - Product catalog display
  - Search by name, SKU, brand
  - Add/edit products
  - Brand association
  - Stock information
  - MRP and unit price
  - Product images
  - Export/print functionality

---

### 📋 Orders Module

#### 10. Order List
- **Route:** `/orders`
- **File:** `src/components/orders/OrderList.tsx`
- **Features:**
  - View all sales orders
  - Filter by date, customer, status
  - Order details view
  - Edit order items
  - GPS location tracking
  - Auto-generated order numbers
  - Export functionality
  - Print orders

#### 11. Quick Order
- **Route:** `/quick-order`
- **File:** `src/components/orders/QuickOrder.tsx`
- **Features:**
  - Fast order entry interface
  - Customer selection
  - Product search and selection
  - Price list integration
  - Scheme application
  - Real-time total calculation
  - Save as draft
  - Submit order

---

### 🧾 Invoice Module

#### 12. Invoice List
- **Route:** `/invoices`
- **File:** `src/components/invoices/InvoiceList.tsx`
- **Features:**
  - View all invoices
  - Search and filter
  - Invoice details
  - Payment status tracking
  - Export/print functionality

#### 13. Invoice Upload
- **Route:** `/invoice-upload`
- **File:** `src/components/invoices/InvoiceUpload.tsx`
- **Features:**
  - Bulk invoice upload via CSV
  - Template download
  - Data validation
  - Error logging
  - Upload history
  - Preview functionality

---

### 💰 Collections Module

#### 14. Collection List
- **Route:** `/collections`
- **File:** `src/components/collections/CollectionList.tsx`
- **Features:**
  - Payment collection tracking
  - Filter by date, customer, mode
  - Payment mode selection (Cash, Cheque, NEFT, etc.)
  - GPS location tracking
  - Add new collections
  - Export/print functionality

#### 15. Collection Report
- **Route:** `/collection-report`
- **File:** `src/components/reports/CollectionReport.tsx`
- **Features:**
  - Collection analytics
  - Date range filtering
  - Mode-wise breakdown
  - User-wise collections
  - Total collection summary
  - Export functionality

---

### 🗺️ Route Management Module

#### 16. Route Master
- **Route:** `/routes`
- **File:** `src/components/routes/RouteMaster.tsx`
- **Features:**
  - Create and manage routes
  - Route code and name
  - Day-wise route planning
  - Active/inactive status
  - Edit/delete routes

#### 17. Route Customer Mapping
- **Route:** `/route-customer-mapping`
- **File:** `src/components/routes/RouteCustomerMapping.tsx`
- **Features:**
  - Assign customers to routes
  - Day-wise customer allocation
  - Bulk customer mapping
  - Search customers
  - View route customers

#### 18. Route User Mapping
- **Route:** `/route-user-mapping`
- **File:** `src/components/routes/RouteUserMapping.tsx`
- **Features:**
  - Assign field staff to routes
  - Day-wise user allocation
  - Multiple route assignment
  - Active date range
  - User workload view

---

### 📍 Beat Plan Module

#### 19. Today's Beat Plan
- **Route:** `/today-plan`
- **File:** `src/components/beatplan/TodayPlan.tsx`
- **Features:**
  - Daily customer visit plan
  - Customers assigned for the day
  - GPS-based check-in
  - Visit status tracking
  - Real-time updates

#### 20. Beat Plan Report
- **Route:** `/beat-plan-report`
- **File:** `src/components/beatplan/BeatPlanReport.tsx`
- **Features:**
  - Historical beat plan data
  - Date range filtering
  - Visit completion status
  - User-wise performance
  - Export functionality

---

### 📦 Inventory Module

#### 21. Daily Stock Upload
- **Route:** `/daily-stock-upload`
- **File:** `src/components/inventory/DailyStockUpload.tsx`
- **Features:**
  - Bulk stock data upload
  - CSV template download
  - Date-wise stock entry
  - Validation and error handling
  - Upload tracking

#### 22. Daily Stock Report
- **Route:** `/daily-stock-report`
- **File:** `src/components/inventory/DailyStockReport.tsx`
- **Features:**
  - Stock level monitoring
  - Date-wise stock view
  - Product-wise stock details
  - Low stock alerts
  - Export functionality

---

### 💲 Pricing Module

#### 23. Price Setup
- **Route:** `/price-setup`
- **File:** `src/components/pricing/PriceSetup.tsx`
- **Access:** Admin Only
- **Features:**
  - Price list creation
  - Product price management
  - MRP and selling price
  - Effective date ranges
  - Bulk price upload
  - Price history tracking
- **Additional Files:**
  - `src/components/pricing/PriceEntry.tsx` (sub-component)
  - `src/components/pricing/PriceUpload.tsx` (sub-component)

---

### 📊 Reports & Analytics Module

#### 24. Reports Dashboard
- **Route:** `/reports`
- **File:** `src/components/reports/ReportsDashboard.tsx`
- **Features:**
  - Central hub for all reports
  - Quick navigation cards
  - Report categories
  - Recent reports access

#### 25. Sale Order Report
- **Route:** `/sale-order-report`
- **File:** `src/components/reports/SaleOrderReport.tsx`
- **Features:**
  - Order-wise analysis
  - Date range filtering
  - Customer-wise orders
  - Product-wise breakdown
  - Value and quantity metrics
  - Export to Excel/CSV

#### 26. Sales Invoice Report
- **Route:** `/sales-invoice-report`
- **File:** `src/components/reports/SalesInvoiceReport.tsx`
- **Features:**
  - Invoice analytics
  - Payment status tracking
  - Customer-wise sales
  - Date range filtering
  - Export functionality

#### 27. Age Wise Outstanding
- **Route:** `/age-wise-outstanding`
- **File:** `src/components/reports/AgeWiseOutstanding.tsx`
- **Features:**
  - Receivables aging analysis
  - 0-30, 31-60, 61-90, 90+ days buckets
  - Customer-wise outstanding
  - Total outstanding summary
  - Export functionality

#### 28. Route Wise Sales
- **Route:** `/route-wise-sales`
- **File:** `src/components/reports/RouteWiseSales.tsx`
- **Features:**
  - Route performance analysis
  - Sales by route
  - Date range comparison
  - Customer count per route
  - Export functionality

#### 29. Field Staff Sales
- **Route:** `/field-staff-sales`
- **File:** `src/components/reports/FieldStaffSales.tsx`
- **Features:**
  - Salesperson performance
  - Target vs achievement
  - Customer coverage
  - Date range analysis
  - Export functionality

#### 30. Brand Wise Insights
- **Route:** `/brand-wise-insights`
- **File:** `src/components/reports/BrandWiseInsights.tsx`
- **Features:**
  - Brand performance analysis
  - Sales by brand
  - Market share insights
  - Trend analysis
  - Export functionality

#### 31. Customer Purchase Pattern
- **Route:** `/customer-purchase-pattern`
- **File:** `src/components/reports/CustomerPurchasePattern.tsx`
- **Features:**
  - Customer buying behavior
  - Frequency analysis
  - Product preferences
  - Purchase trends
  - Export functionality

#### 32. Party Wise Drilldown
- **Route:** `/party-wise-drilldown`
- **File:** `src/components/reports/PartyWiseDrillDown.tsx`
- **Features:**
  - Detailed customer analysis
  - Product-wise purchases
  - Transaction history
  - Value and quantity breakdown
  - Export functionality

#### 33. Brand-Route Insights
- **Route:** `/brand-route-insights`
- **File:** `src/components/reports/BrandRouteInsights.tsx`
- **Features:**
  - Brand performance by route
  - Cross-analysis matrix
  - Territory-wise brand sales
  - Export functionality

#### 34. Route-Brand Insights
- **Route:** `/route-brand-insights`
- **File:** `src/components/reports/RouteBrandInsights.tsx`
- **Features:**
  - Route performance by brand
  - Brand distribution analysis
  - Route optimization insights
  - Export functionality

---

### 🔧 Utility Screens

#### 35. Upload Error Log
- **Route:** `/upload-errors`
- **File:** `src/components/shared/UploadErrorLog.tsx`
- **Features:**
  - View all upload errors
  - Error details and messages
  - Upload timestamp
  - User tracking
  - Filter by upload type
  - Clear error log

---

## 🧩 Shared/Reusable Components

### Core Shared Components

1. **DataTable**
   - **File:** `src/components/shared/DataTable.tsx`
   - **Purpose:** Reusable table component with sorting, search, pagination
   - **Used By:** Multiple screens

2. **PageHeader**
   - **File:** `src/components/shared/PageHeader.tsx`
   - **Purpose:** Consistent page headers across screens
   - **Features:** Title, breadcrumbs, action buttons

3. **ShareExport**
   - **File:** `src/components/shared/ShareExport.tsx`
   - **Purpose:** Export and share functionality
   - **Formats:** CSV, Excel, PDF, Print

4. **Layout**
   - **File:** `src/components/shared/Layout.tsx`
   - **Purpose:** Main application layout with navigation
   - **Features:** Sidebar, header, responsive design

5. **RouteList**
   - **File:** `src/components/routes/RouteList.tsx`
   - **Purpose:** Route selection dropdown/list component

---

## 🔌 Context & State Management

### Authentication Context
- **File:** `src/contexts/AuthContext.tsx`
- **Purpose:** Global authentication state
- **Features:**
  - User session management
  - Login/logout functionality
  - Role-based access control (Admin, User)
  - Supabase auth integration

---

## 🛠️ Utility Functions

### 1. Date Parser
- **File:** `src/utils/dateParser.ts`
- **Purpose:** Parse various date formats from CSV uploads
- **Supports:** DD/MM/YYYY, MM/DD/YYYY, ISO formats

### 2. GPS Utilities
- **File:** `src/utils/gps.ts`
- **Purpose:** Capture and store GPS coordinates
- **Used By:** Orders, Collections, CRM activities

### 3. Upload Error Logger
- **File:** `src/utils/uploadErrorLogger.ts`
- **Purpose:** Log upload errors to database
- **Features:** Error tracking, user association, timestamp

### 4. Print Utility
- **File:** `src/utils/printUtility.ts`
- **Purpose:** Browser print functionality
- **Used By:** Reports, invoices, orders

---

## 📡 API Integration

### Supabase Client
- **File:** `src/lib/supabase.ts`
- **Purpose:** Initialize Supabase client
- **Configuration:**
  - URL: `VITE_SUPABASE_URL`
  - Anon Key: `VITE_SUPABASE_ANON_KEY`

---

## 🗃️ Database Tables (Reference)

All screens interact with Supabase PostgreSQL tables:

- `users` - User accounts and authentication
- `company_master` - Company information
- `branch_master` - Branch details
- `brand_master` - Product brands
- `customer_master` - Customer database
- `product_master` - Product catalog
- `route_master` - Route definitions
- `route_customer_mapping` - Customer route assignments
- `user_route_mapping` - User route assignments
- `sale_order_hdr` / `sale_order_dtl` - Sales orders
- `invoice_hdr` / `invoice_dtl` - Invoices
- `collection` - Payment collections
- `daily_stock` - Stock levels
- `beat_plan` - Daily visit plans
- `crm_activity` - CRM activities
- `crm_activity_history` - Activity history
- `pricelist_master` - Price lists
- `st_pricelist` - Product prices
- `scheme_master` - Promotional schemes
- `upload_error_tbl` - Upload error logs
- `user_tracking` - User activity tracking
- `age_wise_outstanding` - Receivables aging

---

## 🎨 Styling & UI Framework

- **Framework:** Tailwind CSS 3.4.1
- **Icons:** Lucide React 0.344.0
- **Design:** Responsive, mobile-first
- **Theme:** Blue color scheme
- **Layout:** Card-based, clean interface

---

## 🔗 Navigation Structure

```
Dashboard (/)
├── CRM
│   ├── Customers (/customers)
│   ├── Customer Upload (/customer-upload)
│   ├── CRM Activities (/crm-activities)
│   └── Activity List (/crm-activity-list)
├── Products (/products)
├── Orders
│   ├── Order List (/orders)
│   └── Quick Order (/quick-order)
├── Invoices
│   ├── Invoice List (/invoices)
│   └── Invoice Upload (/invoice-upload)
├── Collections
│   ├── Collection List (/collections)
│   └── Collection Report (/collection-report)
├── Routes
│   ├── Route Master (/routes)
│   ├── Customer Mapping (/route-customer-mapping)
│   └── User Mapping (/route-user-mapping)
├── Beat Plan
│   ├── Today's Plan (/today-plan)
│   └── Beat Plan Report (/beat-plan-report)
├── Inventory
│   ├── Stock Upload (/daily-stock-upload)
│   └── Stock Report (/daily-stock-report)
├── Reports (/reports)
│   ├── Sale Order Report (/sale-order-report)
│   ├── Sales Invoice Report (/sales-invoice-report)
│   ├── Age Wise Outstanding (/age-wise-outstanding)
│   ├── Route Wise Sales (/route-wise-sales)
│   ├── Field Staff Sales (/field-staff-sales)
│   ├── Brand Wise Insights (/brand-wise-insights)
│   ├── Customer Purchase Pattern (/customer-purchase-pattern)
│   ├── Party Wise Drilldown (/party-wise-drilldown)
│   ├── Brand-Route Insights (/brand-route-insights)
│   └── Route-Brand Insights (/route-brand-insights)
├── Admin (Admin Only)
│   ├── Admin Panel (/admin)
│   └── Price Setup (/price-setup)
└── Utilities
    └── Upload Errors (/upload-errors)
```

---

## 🚀 Migration Checklist

When migrating to a new bolt.new application:

### 1. Core Files (Required)
- [ ] `src/App.tsx` - Main routing configuration
- [ ] `src/main.tsx` - Application entry point
- [ ] `index.html` - HTML template
- [ ] `src/contexts/AuthContext.tsx` - Authentication context
- [ ] `src/lib/supabase.ts` - Supabase client
- [ ] `src/types/index.ts` - TypeScript types

### 2. Shared Components (Required)
- [ ] `src/components/shared/Layout.tsx`
- [ ] `src/components/shared/Dashboard.tsx`
- [ ] `src/components/shared/DataTable.tsx`
- [ ] `src/components/shared/PageHeader.tsx`
- [ ] `src/components/shared/ShareExport.tsx`
- [ ] `src/components/shared/UploadErrorLog.tsx`

### 3. Authentication
- [ ] `src/components/auth/Login.tsx`

### 4. Feature Modules (Copy as needed)
- [ ] CRM components (`src/components/crm/*`)
- [ ] Admin components (`src/components/admin/*`)
- [ ] Product components (`src/components/products/*`)
- [ ] Order components (`src/components/orders/*`)
- [ ] Invoice components (`src/components/invoices/*`)
- [ ] Collection components (`src/components/collections/*`)
- [ ] Route components (`src/components/routes/*`)
- [ ] Beat plan components (`src/components/beatplan/*`)
- [ ] Inventory components (`src/components/inventory/*`)
- [ ] Pricing components (`src/components/pricing/*`)
- [ ] Report components (`src/components/reports/*`)

### 5. Utilities
- [ ] `src/utils/dateParser.ts`
- [ ] `src/utils/gps.ts`
- [ ] `src/utils/uploadErrorLogger.ts`
- [ ] `src/utils/printUtility.ts`

### 6. Configuration Files
- [ ] `package.json` - Dependencies
- [ ] `vite.config.ts` - Vite configuration
- [ ] `tsconfig.json` - TypeScript configuration
- [ ] `tailwind.config.js` - Tailwind CSS
- [ ] `postcss.config.js` - PostCSS
- [ ] `.env` - Environment variables

### 7. Database Migrations
- [ ] Copy all files from `supabase/migrations/`
- [ ] Apply migrations in chronological order

### 8. Environment Variables
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

## 📦 Dependencies Required

```json
{
  "dependencies": {
    "@supabase/supabase-js": "^2.39.3",
    "lucide-react": "^0.344.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.22.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.55",
    "@types/react-dom": "^18.2.19",
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.3.3",
    "vite": "^5.4.8"
  }
}
```

---

## 🎯 Key Features by Screen

### Features Matrix

| Feature | Screens Supporting It |
|---------|----------------------|
| CSV Upload | Customer Upload, Invoice Upload, Stock Upload, Price Upload |
| Export (CSV/Excel) | Almost all list and report screens |
| Print | Reports, Invoices, Orders |
| GPS Tracking | Orders, Collections, CRM Activities |
| Search & Filter | All list screens |
| Date Range Filtering | All reports |
| Add/Edit/Delete | Master data screens |
| Role-based Access | Admin Panel, Price Setup |
| Real-time Updates | Dashboard, Today's Plan |
| Error Logging | All upload screens |
| Bulk Operations | Upload screens, Customer mapping |

---

## 📋 Common Patterns

### 1. Data Fetching Pattern
```typescript
useEffect(() => {
  fetchData();
}, []);

const fetchData = async () => {
  const { data, error } = await supabase
    .from('table_name')
    .select('*');
  // Handle data/error
};
```

### 2. Form Submission Pattern
```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  const { error } = await supabase
    .from('table_name')
    .insert(formData);
  // Handle success/error
};
```

### 3. CSV Upload Pattern
```typescript
const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  // Parse CSV
  // Validate data
  // Insert to Supabase
  // Log errors
};
```

### 4. Export Pattern
```typescript
const handleExport = () => {
  // Convert data to CSV format
  // Create blob and download link
  // Trigger download
};
```

---

## 🔒 Security Notes

- All screens require authentication (except Login)
- Admin screens have additional role checks
- Row Level Security (RLS) enabled on all Supabase tables
- GPS tracking for field operations
- Audit trails (created_by, updated_at) on all transactions
- User tracking for administrative operations

---

## 📞 Support & Documentation

For questions about specific screens or implementation details:
- Refer to component source files (well-commented)
- Check `BUILD_INFO.md` for build details
- Review `DEPLOYMENT-INSTRUCTIONS.md` for deployment
- Database schema in `supabase/migrations/`

---

**Document Version:** 1.0
**Last Updated:** December 20, 2024
**Total Screens:** 35
**Total Components:** 46+
**Total Routes:** 34
