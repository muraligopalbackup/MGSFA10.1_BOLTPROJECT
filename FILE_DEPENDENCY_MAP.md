# File Dependency Map - Technical Migration Guide

## 🗂️ Complete File Structure

This document maps every file and its dependencies for technical migration to another bolt.new application.

---

## 📁 Root Configuration Files

### 1. `package.json`
**Purpose:** Project dependencies and scripts
**Migration Priority:** CRITICAL (Copy first)
```json
{
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build"
  }
}
```

### 2. `vite.config.ts`
**Purpose:** Vite build configuration
**Dependencies:** None
**Migration Priority:** CRITICAL

### 3. `tsconfig.json` (+ tsconfig.app.json, tsconfig.node.json)
**Purpose:** TypeScript configuration
**Dependencies:** None
**Migration Priority:** CRITICAL

### 4. `tailwind.config.js`
**Purpose:** Tailwind CSS configuration
**Dependencies:** None
**Migration Priority:** CRITICAL

### 5. `postcss.config.js`
**Purpose:** PostCSS configuration (for Tailwind)
**Dependencies:** None
**Migration Priority:** CRITICAL

### 6. `.env`
**Purpose:** Environment variables for Supabase
**Migration Priority:** CRITICAL (Update with new Supabase credentials)
```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

### 7. `index.html`
**Purpose:** HTML entry point
**Dependencies:** `/src/main.tsx`
**Migration Priority:** CRITICAL

---

## 📂 Source Code Structure

### Core Application Files

#### `src/main.tsx`
**Purpose:** React application entry point
**Dependencies:**
- `./App.tsx`
- `./index.css`
**Migration Priority:** CRITICAL
**Code Pattern:**
```typescript
import App from './App'
import './index.css'
ReactDOM.createRoot(document.getElementById('root')!)
```

#### `src/App.tsx`
**Purpose:** Main routing and application structure
**Dependencies:**
- `react-router-dom`
- `./contexts/AuthContext`
- All component imports (36 components)
**Migration Priority:** CRITICAL
**Exports:** Default App component with BrowserRouter

#### `src/index.css`
**Purpose:** Global styles and Tailwind imports
**Dependencies:** Tailwind CSS
**Migration Priority:** HIGH

#### `src/vite-env.d.ts`
**Purpose:** Vite TypeScript definitions
**Migration Priority:** MEDIUM

---

## 🔐 Authentication & Context

### `src/contexts/AuthContext.tsx`
**Purpose:** Global authentication state management
**Dependencies:**
- `react`
- `@supabase/supabase-js`
- `../lib/supabase`
**Migration Priority:** CRITICAL
**Exports:**
- `AuthProvider` component
- `useAuth` hook
- Types: `User`, `AuthContextType`

**Key Functions:**
- `signIn(email, password)`
- `signUp(email, password, userData)`
- `signOut()`
- `isAdmin()`
- Session management

---

## 🔌 API Integration

### `src/lib/supabase.ts`
**Purpose:** Supabase client initialization
**Dependencies:**
- `@supabase/supabase-js`
- Environment variables
**Migration Priority:** CRITICAL
**Exports:** `supabase` client instance

---

## 📘 TypeScript Types

### `src/types/index.ts`
**Purpose:** Shared TypeScript interfaces and types
**Dependencies:** None
**Migration Priority:** HIGH
**Exports:**
- `User`
- `Company`
- `Branch`
- `Brand`
- `Customer`
- `Product`
- `Order`
- `OrderDetail`
- `Invoice`
- `Collection`
- `Route`
- `BeatPlan`
- `CRMActivity`
- `PriceList`
- And more...

---

## 🛠️ Utility Functions

### 1. `src/utils/dateParser.ts`
**Purpose:** Parse date strings from various formats
**Dependencies:** None
**Used By:** Upload components
**Migration Priority:** HIGH
**Exports:**
- `parseDate(dateString)` - Returns Date object

### 2. `src/utils/gps.ts`
**Purpose:** Capture and store GPS coordinates
**Dependencies:**
- `../lib/supabase`
- Browser Geolocation API
**Used By:**
- Order components
- Collection components
- CRM activity components
**Migration Priority:** HIGH
**Exports:**
- `captureLocation()`
- `logGPSLocation(userId, actionType, recordId, latitude, longitude)`

### 3. `src/utils/uploadErrorLogger.ts`
**Purpose:** Log upload errors to database
**Dependencies:**
- `../lib/supabase`
**Used By:** All upload components
**Migration Priority:** HIGH
**Exports:**
- `logUploadError(uploadType, errorMessage, rowData, userId)`

### 4. `src/utils/printUtility.ts`
**Purpose:** Browser print functionality
**Dependencies:** None
**Used By:** Report components
**Migration Priority:** MEDIUM
**Exports:**
- `printTable(containerId)`

---

## 🧩 Shared Components (Foundation Layer)

### 1. `src/components/shared/Layout.tsx`
**Purpose:** Main application layout with navigation
**Dependencies:**
- `react-router-dom` (Link, useNavigate)
- `lucide-react` (various icons)
- `../../contexts/AuthContext`
**Used By:** App.tsx (wraps all protected routes)
**Migration Priority:** CRITICAL
**Features:**
- Responsive sidebar
- Navigation menu
- User profile dropdown
- Logout functionality
- Mobile menu

### 2. `src/components/shared/Dashboard.tsx`
**Purpose:** Main dashboard/landing page
**Dependencies:**
- `react-router-dom` (Link)
- `lucide-react` (icons)
- `../../contexts/AuthContext`
- `../../lib/supabase`
**Route:** `/dashboard`
**Migration Priority:** CRITICAL
**Features:**
- KPI cards
- Quick navigation
- Recent activity
- User-specific data

### 3. `src/components/shared/DataTable.tsx`
**Purpose:** Reusable data table with search, sort, pagination
**Dependencies:**
- `react`
- `lucide-react`
**Used By:** Almost all list screens
**Migration Priority:** CRITICAL
**Props:**
- `columns: Array<{key, label, sortable, render}>`
- `data: Array<any>`
- `searchable: boolean`
- `onEdit, onDelete, onView` callbacks

### 4. `src/components/shared/PageHeader.tsx`
**Purpose:** Consistent page headers
**Dependencies:**
- `lucide-react`
**Used By:** Most screens
**Migration Priority:** HIGH
**Props:**
- `title: string`
- `subtitle?: string`
- `action?: ReactNode`

### 5. `src/components/shared/ShareExport.tsx`
**Purpose:** Export and share functionality
**Dependencies:**
- `lucide-react`
**Used By:** Report and list screens
**Migration Priority:** HIGH
**Props:**
- `data: Array<any>`
- `filename: string`
- `columns: Array<{key, label}>`
**Exports:**
- CSV download
- Excel download
- Print
- Share (Web Share API)

### 6. `src/components/shared/UploadErrorLog.tsx`
**Purpose:** View upload error logs
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `./DataTable`
- `./PageHeader`
**Route:** `/upload-errors`
**Migration Priority:** HIGH

---

## 🔐 Authentication Components

### `src/components/auth/Login.tsx`
**Purpose:** Login screen
**Dependencies:**
- `react-router-dom` (useNavigate)
- `lucide-react`
- `../../contexts/AuthContext`
**Route:** `/login`
**Migration Priority:** CRITICAL
**Features:**
- Email/password form
- Error handling
- Auto-redirect on login

---

## 👥 Admin Components

### 1. `src/components/admin/AdminPanel.tsx`
**Purpose:** Admin dashboard with tabs
**Dependencies:**
- `react`
- `lucide-react`
- `./UserManagement`
- `./CompanyManagement`
- `./BranchManagement`
- `./BrandManagement`
- `./PriceListManagement`
- `./SchemeManagement`
- `./UserTracking`
**Route:** `/admin`
**Access:** Admin only
**Migration Priority:** HIGH

### 2. `src/components/admin/UserManagement.tsx`
**Purpose:** Manage users
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Migration Priority:** HIGH
**Features:**
- Add/edit/delete users
- Role assignment
- Company/branch assignment

### 3. `src/components/admin/CompanyManagement.tsx`
**Purpose:** Manage companies
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Migration Priority:** HIGH

### 4. `src/components/admin/BranchManagement.tsx`
**Purpose:** Manage branches
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Migration Priority:** HIGH

### 5. `src/components/admin/BrandManagement.tsx`
**Purpose:** Manage brands
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Migration Priority:** HIGH

### 6. `src/components/admin/PriceListManagement.tsx`
**Purpose:** Manage price lists
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Migration Priority:** HIGH

### 7. `src/components/admin/SchemeManagement.tsx`
**Purpose:** Manage promotional schemes
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Migration Priority:** HIGH

### 8. `src/components/admin/UserTracking.tsx`
**Purpose:** Track user activities
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Migration Priority:** MEDIUM

---

## 🤝 CRM Components

### 1. `src/components/crm/CustomerList.tsx`
**Purpose:** Customer database management
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/gps`
- `lucide-react`
- `../shared/DataTable`
- `../shared/PageHeader`
- `../shared/ShareExport`
**Route:** `/customers`
**Migration Priority:** HIGH
**Features:**
- CRUD operations
- Search/filter
- GPS location
- Image upload
- Export

### 2. `src/components/crm/CustomerUpload.tsx`
**Purpose:** Bulk customer upload
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/dateParser`
- `../../utils/uploadErrorLogger`
- `lucide-react`
**Route:** `/customer-upload`
**Migration Priority:** HIGH

### 3. `src/components/crm/CRMActivityManager.tsx`
**Purpose:** Create/manage CRM activities
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/gps`
- `lucide-react`
**Route:** `/crm-activities`
**Migration Priority:** HIGH

### 4. `src/components/crm/CRMActivityList.tsx`
**Purpose:** View CRM activities
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
**Route:** `/crm-activity-list`
**Migration Priority:** HIGH

---

## 📦 Product Components

### `src/components/products/ProductList.tsx`
**Purpose:** Product catalog management
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/PageHeader`
- `../shared/ShareExport`
**Route:** `/products`
**Migration Priority:** HIGH

---

## 📋 Order Components

### 1. `src/components/orders/OrderList.tsx`
**Purpose:** View and manage orders
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/gps`
- `lucide-react`
- `../shared/DataTable`
- `../shared/PageHeader`
- `../shared/ShareExport`
**Route:** `/orders`
**Migration Priority:** HIGH

### 2. `src/components/orders/QuickOrder.tsx`
**Purpose:** Fast order entry
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/gps`
- `lucide-react`
**Route:** `/quick-order`
**Migration Priority:** HIGH

---

## 🧾 Invoice Components

### 1. `src/components/invoices/InvoiceList.tsx`
**Purpose:** View invoices
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/PageHeader`
**Route:** `/invoices`
**Migration Priority:** MEDIUM

### 2. `src/components/invoices/InvoiceUpload.tsx`
**Purpose:** Bulk invoice upload
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/dateParser`
- `../../utils/uploadErrorLogger`
- `lucide-react`
**Route:** `/invoice-upload`
**Migration Priority:** MEDIUM

---

## 💰 Collection Components

### 1. `src/components/collections/CollectionList.tsx`
**Purpose:** Payment collections management
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/gps`
- `lucide-react`
- `../shared/DataTable`
- `../shared/PageHeader`
- `../shared/ShareExport`
**Route:** `/collections`
**Migration Priority:** HIGH

---

## 🗺️ Route Components

### 1. `src/components/routes/RouteMaster.tsx`
**Purpose:** Route management
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Route:** `/routes`
**Migration Priority:** HIGH

### 2. `src/components/routes/RouteList.tsx`
**Purpose:** Route selection helper
**Dependencies:**
- `../../lib/supabase`
**Used By:** Mapping components
**Migration Priority:** HIGH
**Note:** Helper component, not a standalone screen

### 3. `src/components/routes/RouteCustomerMapping.tsx`
**Purpose:** Map customers to routes
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `./RouteList`
**Route:** `/route-customer-mapping`
**Migration Priority:** HIGH

### 4. `src/components/routes/RouteUserMapping.tsx`
**Purpose:** Map users to routes
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Route:** `/route-user-mapping`
**Migration Priority:** HIGH

---

## 📍 Beat Plan Components

### 1. `src/components/beatplan/TodayPlan.tsx`
**Purpose:** Today's visit plan
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/gps`
- `lucide-react`
**Route:** `/today-plan`
**Migration Priority:** HIGH

### 2. `src/components/beatplan/BeatPlanReport.tsx`
**Purpose:** Beat plan analytics
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/beat-plan-report`
**Migration Priority:** MEDIUM

---

## 📦 Inventory Components

### 1. `src/components/inventory/DailyStockUpload.tsx`
**Purpose:** Bulk stock upload
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/dateParser`
- `../../utils/uploadErrorLogger`
- `lucide-react`
**Route:** `/daily-stock-upload`
**Migration Priority:** MEDIUM

### 2. `src/components/inventory/DailyStockReport.tsx`
**Purpose:** Stock level report
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/daily-stock-report`
**Migration Priority:** MEDIUM

---

## 💲 Pricing Components

### 1. `src/components/pricing/PriceSetup.tsx`
**Purpose:** Price list management (main)
**Dependencies:**
- `react`
- `lucide-react`
- `./PriceEntry`
- `./PriceUpload`
**Route:** `/price-setup`
**Access:** Admin only
**Migration Priority:** HIGH

### 2. `src/components/pricing/PriceEntry.tsx`
**Purpose:** Manual price entry
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
**Used By:** PriceSetup
**Migration Priority:** HIGH

### 3. `src/components/pricing/PriceUpload.tsx`
**Purpose:** Bulk price upload
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `../../utils/dateParser`
- `../../utils/uploadErrorLogger`
- `lucide-react`
**Used By:** PriceSetup
**Migration Priority:** HIGH

---

## 📊 Report Components

### 1. `src/components/reports/ReportsDashboard.tsx`
**Purpose:** Reports hub
**Dependencies:**
- `react-router-dom`
- `lucide-react`
**Route:** `/reports`
**Migration Priority:** MEDIUM

### 2. `src/components/reports/SaleOrderReport.tsx`
**Purpose:** Order analytics
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/PageHeader`
- `../shared/ShareExport`
**Route:** `/sale-order-report`
**Migration Priority:** MEDIUM

### 3. `src/components/reports/SalesInvoiceReport.tsx`
**Purpose:** Invoice analytics
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/sales-invoice-report`
**Migration Priority:** MEDIUM

### 4. `src/components/reports/AgeWiseOutstanding.tsx`
**Purpose:** Receivables aging
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/age-wise-outstanding`
**Migration Priority:** HIGH

### 5. `src/components/reports/RouteWiseSales.tsx`
**Purpose:** Route performance
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/route-wise-sales`
**Migration Priority:** MEDIUM

### 6. `src/components/reports/FieldStaffSales.tsx`
**Purpose:** Salesperson performance
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/field-staff-sales`
**Migration Priority:** MEDIUM

### 7. `src/components/reports/BrandWiseInsights.tsx`
**Purpose:** Brand analytics
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/brand-wise-insights`
**Migration Priority:** MEDIUM

### 8. `src/components/reports/CustomerPurchasePattern.tsx`
**Purpose:** Customer behavior
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/customer-purchase-pattern`
**Migration Priority:** MEDIUM

### 9. `src/components/reports/PartyWiseDrillDown.tsx`
**Purpose:** Customer detail analysis
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/party-wise-drilldown`
**Migration Priority:** MEDIUM

### 10. `src/components/reports/BrandRouteInsights.tsx`
**Purpose:** Brand by route analysis
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/brand-route-insights`
**Migration Priority:** MEDIUM

### 11. `src/components/reports/RouteBrandInsights.tsx`
**Purpose:** Route by brand analysis
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/route-brand-insights`
**Migration Priority:** MEDIUM

### 12. `src/components/reports/CollectionReport.tsx`
**Purpose:** Collection analytics
**Dependencies:**
- `../../lib/supabase`
- `../../contexts/AuthContext`
- `lucide-react`
- `../shared/DataTable`
- `../shared/ShareExport`
**Route:** `/collection-report`
**Migration Priority:** MEDIUM

---

## 🗄️ Database Migrations

All files in `supabase/migrations/` must be copied in order:

1. `20251126105230_fix_security_issues_indexes_and_rls.sql`
2. `20251126105553_enable_rls_for_company_branch_with_service_role.sql`
3. `20251129142348_add_bulk_upload_tracking_and_product_fields.sql`
4. `20251130083305_add_day_of_week_to_user_route_mapping.sql`
5. `20251130094245_fix_beat_plan_rls_for_anon_access.sql`
6. `20251130110501_fix_age_wise_outstanding_rls_for_anon.sql`
7. `20251130114055_add_gps_location_to_transactions.sql`
8. `20251130131713_create_crm_activity_tables.sql`
9. `20251130132410_fix_crm_rls_policy.sql`
10. `20251130133245_fix_crm_and_add_history.sql`
11. `20251130135118_add_mrp_unit_price_and_price_list.sql`
12. `20251201094617_create_upload_error_tbl.sql`
13. `20251202070849_add_st_price_list.sql`
14. `20251202071910_add_user_tracking_fields.sql`
15. `20251202073059_create_quick_order_table.sql`
16. `20251202073651_fix_quick_order_rls_for_anon.sql`
17. `20251202101504_create_pricelist_master_tbl.sql`
18. `20251202103057_fix_pricelist_created_by_constraint.sql`
19. `20251203143336_add_customer_image_fields.sql`
20. `20251204014827_add_district_column_to_customers.sql`
21. `20251204070625_create_scheme_master_table.sql`
22. `20251204082115_fix_scheme_master_rls_for_anon.sql`
23. `20251204082528_fix_scheme_master_created_by_constraint.sql`
24. `20251205114116_add_edited_tracking_to_orders.sql`
25. `20251205114855_create_document_number_generator.sql`
26. `20251218154346_fix_upload_error_log_anon_access.sql`
27. `20251219001121_fix_upload_error_tbl_created_by_constraint.sql`
28. `20251219003007_allow_null_mobile_no_in_customers.sql`
29. `20251219133815_create_route_wise_sales_function.sql`

**Migration Priority:** CRITICAL

---

## 📊 Dependency Graph (Visual)

```
index.html
  └── src/main.tsx
       ├── src/index.css
       └── src/App.tsx
            ├── src/contexts/AuthContext.tsx
            │    └── src/lib/supabase.ts
            │
            ├── src/components/auth/Login.tsx
            │    └── AuthContext
            │
            ├── src/components/shared/Layout.tsx
            │    ├── AuthContext
            │    └── lucide-react
            │
            ├── src/components/shared/Dashboard.tsx
            │    ├── AuthContext
            │    ├── supabase
            │    └── lucide-react
            │
            └── [35 Feature Components]
                 ├── AuthContext (all)
                 ├── supabase (all)
                 ├── lucide-react (all)
                 ├── src/utils/* (many)
                 ├── src/types/index.ts (many)
                 └── src/components/shared/* (many)
```

---

## 🎯 Migration Priority Order

### Phase 1: Foundation (CRITICAL - Must migrate first)
1. `package.json`
2. Configuration files (vite, tsconfig, tailwind, postcss)
3. `.env` (with new credentials)
4. `index.html`
5. `src/main.tsx`
6. `src/index.css`
7. `src/vite-env.d.ts`

### Phase 2: Core Infrastructure (CRITICAL)
8. `src/lib/supabase.ts`
9. `src/types/index.ts`
10. `src/contexts/AuthContext.tsx`
11. `src/App.tsx`

### Phase 3: Utilities (HIGH)
12. `src/utils/dateParser.ts`
13. `src/utils/gps.ts`
14. `src/utils/uploadErrorLogger.ts`
15. `src/utils/printUtility.ts`

### Phase 4: Shared Components (HIGH)
16. `src/components/shared/Layout.tsx`
17. `src/components/shared/DataTable.tsx`
18. `src/components/shared/PageHeader.tsx`
19. `src/components/shared/ShareExport.tsx`
20. `src/components/shared/Dashboard.tsx`
21. `src/components/shared/UploadErrorLog.tsx`
22. `src/components/auth/Login.tsx`

### Phase 5: Feature Components (HIGH - Copy as needed)
23-70. All feature components (CRM, Orders, Reports, etc.)

### Phase 6: Database (CRITICAL)
71. All Supabase migrations (in order)

---

## 🔄 Import Path Patterns

Most components follow these import patterns:

```typescript
// External dependencies
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IconName } from 'lucide-react';

// Context & lib
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

// Types
import type { TypeName } from '../../types';

// Utilities
import { utilFunction } from '../../utils/utilFile';

// Shared components
import ComponentName from '../shared/ComponentName';
```

---

## 📦 NPM Package Dependencies

### Production Dependencies
```json
{
  "@supabase/supabase-js": "^2.39.3",
  "lucide-react": "^0.344.0",
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^6.22.0"
}
```

### Development Dependencies
```json
{
  "@types/react": "^18.2.55",
  "@types/react-dom": "^18.2.19",
  "@typescript-eslint/eslint-plugin": "^6.21.0",
  "@typescript-eslint/parser": "^6.21.0",
  "@vitejs/plugin-react": "^4.2.1",
  "autoprefixer": "^10.4.17",
  "eslint": "^8.56.0",
  "eslint-plugin-react-hooks": "^4.6.0",
  "eslint-plugin-react-refresh": "^0.4.5",
  "postcss": "^8.4.35",
  "tailwindcss": "^3.4.1",
  "typescript": "^5.3.3",
  "vite": "^5.4.8"
}
```

---

## ✅ Migration Checklist

```
Configuration
[ ] package.json
[ ] vite.config.ts
[ ] tsconfig.json, tsconfig.app.json, tsconfig.node.json
[ ] tailwind.config.js
[ ] postcss.config.js
[ ] .env (update credentials)
[ ] index.html

Core App
[ ] src/main.tsx
[ ] src/index.css
[ ] src/App.tsx
[ ] src/vite-env.d.ts

Infrastructure
[ ] src/lib/supabase.ts
[ ] src/types/index.ts
[ ] src/contexts/AuthContext.tsx

Utilities
[ ] src/utils/dateParser.ts
[ ] src/utils/gps.ts
[ ] src/utils/uploadErrorLogger.ts
[ ] src/utils/printUtility.ts

Shared Components
[ ] src/components/shared/Layout.tsx
[ ] src/components/shared/Dashboard.tsx
[ ] src/components/shared/DataTable.tsx
[ ] src/components/shared/PageHeader.tsx
[ ] src/components/shared/ShareExport.tsx
[ ] src/components/shared/UploadErrorLog.tsx

Auth
[ ] src/components/auth/Login.tsx

Admin (8 files)
[ ] src/components/admin/AdminPanel.tsx
[ ] src/components/admin/UserManagement.tsx
[ ] src/components/admin/CompanyManagement.tsx
[ ] src/components/admin/BranchManagement.tsx
[ ] src/components/admin/BrandManagement.tsx
[ ] src/components/admin/PriceListManagement.tsx
[ ] src/components/admin/SchemeManagement.tsx
[ ] src/components/admin/UserTracking.tsx

CRM (4 files)
[ ] src/components/crm/CustomerList.tsx
[ ] src/components/crm/CustomerUpload.tsx
[ ] src/components/crm/CRMActivityManager.tsx
[ ] src/components/crm/CRMActivityList.tsx

Products (1 file)
[ ] src/components/products/ProductList.tsx

Orders (2 files)
[ ] src/components/orders/OrderList.tsx
[ ] src/components/orders/QuickOrder.tsx

Invoices (2 files)
[ ] src/components/invoices/InvoiceList.tsx
[ ] src/components/invoices/InvoiceUpload.tsx

Collections (1 file)
[ ] src/components/collections/CollectionList.tsx

Routes (4 files)
[ ] src/components/routes/RouteMaster.tsx
[ ] src/components/routes/RouteList.tsx
[ ] src/components/routes/RouteCustomerMapping.tsx
[ ] src/components/routes/RouteUserMapping.tsx

Beat Plan (2 files)
[ ] src/components/beatplan/TodayPlan.tsx
[ ] src/components/beatplan/BeatPlanReport.tsx

Inventory (2 files)
[ ] src/components/inventory/DailyStockUpload.tsx
[ ] src/components/inventory/DailyStockReport.tsx

Pricing (3 files)
[ ] src/components/pricing/PriceSetup.tsx
[ ] src/components/pricing/PriceEntry.tsx
[ ] src/components/pricing/PriceUpload.tsx

Reports (12 files)
[ ] src/components/reports/ReportsDashboard.tsx
[ ] src/components/reports/SaleOrderReport.tsx
[ ] src/components/reports/SalesInvoiceReport.tsx
[ ] src/components/reports/AgeWiseOutstanding.tsx
[ ] src/components/reports/RouteWiseSales.tsx
[ ] src/components/reports/FieldStaffSales.tsx
[ ] src/components/reports/BrandWiseInsights.tsx
[ ] src/components/reports/CustomerPurchasePattern.tsx
[ ] src/components/reports/PartyWiseDrillDown.tsx
[ ] src/components/reports/BrandRouteInsights.tsx
[ ] src/components/reports/RouteBrandInsights.tsx
[ ] src/components/reports/CollectionReport.tsx

Database
[ ] supabase/migrations/* (29 files in chronological order)

Post-Migration
[ ] npm install
[ ] Update .env with new Supabase credentials
[ ] Apply database migrations
[ ] npm run build (verify build)
[ ] npm run dev (test locally)
```

---

## 🔍 Common Issues & Solutions

### Issue 1: Import Path Errors
**Solution:** Check relative path depth (../ vs ../../)

### Issue 2: Supabase Client Not Found
**Solution:** Ensure `src/lib/supabase.ts` is migrated and `.env` is configured

### Issue 3: Auth Context Not Working
**Solution:** Verify `AuthProvider` wraps `<AppRoutes>` in App.tsx

### Issue 4: DataTable Not Found
**Solution:** Migrate `src/components/shared/DataTable.tsx` first

### Issue 5: Build Fails with Type Errors
**Solution:** Migrate `src/types/index.ts` before feature components

---

**Document Version:** 1.0
**Total Files:** 70+ source files + 29 migrations
**Last Updated:** December 20, 2024
