# Sales Management System - Project Structure

## Overview
This is a comprehensive sales and distribution management system built with React, TypeScript, Vite, and Supabase.

## Directory Structure

```
sales-management-system/
│
├── dist/                           # Production build output
│   ├── assets/                     # Compiled JS and CSS
│   ├── index.html                  # Production HTML
│   └── _redirects                  # Netlify/deployment redirects
│
├── supabase/                       # Database migrations
│   └── migrations/                 # SQL migration files (chronological)
│       ├── 20251126105230_fix_security_issues_indexes_and_rls.sql
│       ├── 20251126105553_enable_rls_for_company_branch_with_service_role.sql
│       ├── 20251129142348_add_bulk_upload_tracking_and_product_fields.sql
│       ├── 20251130083305_add_day_of_week_to_user_route_mapping.sql
│       ├── 20251130094245_fix_beat_plan_rls_for_anon_access.sql
│       ├── 20251130110501_fix_age_wise_outstanding_rls_for_anon.sql
│       ├── 20251130114055_add_gps_location_to_transactions.sql
│       ├── 20251130131713_create_crm_activity_tables.sql
│       ├── 20251130132410_fix_crm_rls_policy.sql
│       ├── 20251130133245_fix_crm_and_add_history.sql
│       ├── 20251130135118_add_mrp_unit_price_and_price_list.sql
│       ├── 20251201094617_create_upload_error_tbl.sql
│       ├── 20251202070849_add_st_price_list.sql
│       ├── 20251202071910_add_user_tracking_fields.sql
│       ├── 20251202073059_create_quick_order_table.sql
│       ├── 20251202073651_fix_quick_order_rls_for_anon.sql
│       ├── 20251202101504_create_pricelist_master_tbl.sql
│       ├── 20251202103057_fix_pricelist_created_by_constraint.sql
│       ├── 20251203143336_add_customer_image_fields.sql
│       ├── 20251204014827_add_district_column_to_customers.sql
│       ├── 20251204070625_create_scheme_master_table.sql
│       ├── 20251204082115_fix_scheme_master_rls_for_anon.sql
│       ├── 20251204082528_fix_scheme_master_created_by_constraint.sql
│       ├── 20251205114116_add_edited_tracking_to_orders.sql
│       ├── 20251205114855_create_document_number_generator.sql
│       ├── 20251218154346_fix_upload_error_log_anon_access.sql
│       ├── 20251219001121_fix_upload_error_tbl_created_by_constraint.sql
│       ├── 20251219003007_allow_null_mobile_no_in_customers.sql
│       ├── 20251219133815_create_route_wise_sales_function.sql
│       ├── 20251220162733_add_branch_to_user_route_mapping.sql
│       └── README.md
│
├── src/                            # Source code
│   ├── components/                 # React components
│   │   ├── admin/                  # Admin management screens
│   │   │   ├── AdminPanel.tsx
│   │   │   ├── BranchManagement.tsx
│   │   │   ├── BrandManagement.tsx
│   │   │   ├── CompanyManagement.tsx
│   │   │   ├── PriceListManagement.tsx
│   │   │   ├── SchemeManagement.tsx
│   │   │   ├── UserManagement.tsx
│   │   │   └── UserTracking.tsx
│   │   │
│   │   ├── auth/                   # Authentication
│   │   │   └── Login.tsx
│   │   │
│   │   ├── beatplan/               # Beat planning
│   │   │   ├── BeatPlanReport.tsx
│   │   │   └── TodayPlan.tsx
│   │   │
│   │   ├── collections/            # Collections management
│   │   │   └── CollectionList.tsx
│   │   │
│   │   ├── crm/                    # CRM functionality
│   │   │   ├── CRMActivityList.tsx
│   │   │   ├── CRMActivityManager.tsx
│   │   │   ├── CustomerList.tsx
│   │   │   └── CustomerUpload.tsx
│   │   │
│   │   ├── inventory/              # Inventory management
│   │   │   ├── DailyStockReport.tsx
│   │   │   └── DailyStockUpload.tsx
│   │   │
│   │   ├── invoices/               # Invoice management
│   │   │   ├── InvoiceList.tsx
│   │   │   └── InvoiceUpload.tsx
│   │   │
│   │   ├── orders/                 # Order management
│   │   │   ├── OrderList.tsx
│   │   │   └── QuickOrder.tsx
│   │   │
│   │   ├── pricing/                # Pricing management
│   │   │   ├── PriceEntry.tsx
│   │   │   ├── PriceSetup.tsx
│   │   │   └── PriceUpload.tsx
│   │   │
│   │   ├── products/               # Product management
│   │   │   └── ProductList.tsx
│   │   │
│   │   ├── reports/                # Reporting & analytics
│   │   │   ├── AgeWiseOutstanding.tsx
│   │   │   ├── BrandRouteInsights.tsx
│   │   │   ├── BrandWiseInsights.tsx
│   │   │   ├── CollectionReport.tsx
│   │   │   ├── CustomerPurchasePattern.tsx
│   │   │   ├── FieldStaffSales.tsx
│   │   │   ├── PartyWiseDrillDown.tsx
│   │   │   ├── ReportsDashboard.tsx
│   │   │   ├── RouteBrandCustomerDrilldown.tsx
│   │   │   ├── RouteBrandInsights.tsx
│   │   │   ├── RouteWiseSales.tsx
│   │   │   ├── SaleOrderReport.tsx
│   │   │   └── SalesInvoiceReport.tsx
│   │   │
│   │   ├── routes/                 # Route management
│   │   │   ├── RouteCustomerMapping.tsx
│   │   │   ├── RouteList.tsx
│   │   │   ├── RouteMaster.tsx
│   │   │   └── RouteUserMapping.tsx
│   │   │
│   │   └── shared/                 # Shared/common components
│   │       ├── Dashboard.tsx
│   │       ├── DataTable.tsx
│   │       ├── Layout.tsx
│   │       ├── PageHeader.tsx
│   │       ├── ShareExport.tsx
│   │       └── UploadErrorLog.tsx
│   │
│   ├── contexts/                   # React contexts
│   │   └── AuthContext.tsx         # Authentication context
│   │
│   ├── lib/                        # Libraries & configurations
│   │   └── supabase.ts             # Supabase client setup
│   │
│   ├── types/                      # TypeScript type definitions
│   │   └── index.ts
│   │
│   ├── utils/                      # Utility functions
│   │   ├── dateParser.ts
│   │   ├── gps.ts
│   │   ├── printUtility.ts
│   │   └── uploadErrorLogger.ts
│   │
│   ├── App.tsx                     # Main App component
│   ├── main.tsx                    # Application entry point
│   ├── index.css                   # Global styles
│   └── vite-env.d.ts               # Vite type definitions
│
├── .env                            # Environment variables (SUPABASE credentials)
├── index.html                      # HTML entry point
├── package.json                    # Dependencies & scripts
├── package-lock.json               # Locked dependencies
├── tsconfig.json                   # TypeScript config (main)
├── tsconfig.app.json               # TypeScript config (app)
├── tsconfig.node.json              # TypeScript config (node)
├── vite.config.ts                  # Vite configuration
├── tailwind.config.js              # Tailwind CSS config
├── postcss.config.js               # PostCSS config
├── eslint.config.js                # ESLint config
│
├── BUILD_INFO.md                   # Build information
├── CODE_PATTERNS_REFERENCE.md      # Code patterns guide
├── DEPLOYMENT-INSTRUCTIONS.md      # Deployment guide
├── FILE_DEPENDENCY_MAP.md          # File dependencies
├── MIGRATION_QUICKSTART.md         # Migration guide
├── UI_SCREENS_INVENTORY.md         # UI screens documentation
├── custom-system-prompt            # Custom AI prompt
└── test_customer_upload.csv        # Sample test data
```

## Key Files Explained

### Configuration Files
- **`.env`** - Contains Supabase URL and API keys (MUST be configured)
- **`package.json`** - Project dependencies and npm scripts
- **`vite.config.ts`** - Vite bundler configuration
- **`tailwind.config.js`** - Tailwind CSS styling configuration
- **`tsconfig.json`** - TypeScript compiler options

### Application Entry
- **`index.html`** - Root HTML file
- **`src/main.tsx`** - React app initialization
- **`src/App.tsx`** - Main application component with routing

### Core Infrastructure
- **`src/lib/supabase.ts`** - Supabase database client
- **`src/contexts/AuthContext.tsx`** - Authentication state management
- **`src/types/index.ts`** - All TypeScript interfaces and types

### Component Organization
Components are organized by feature/module:
- **admin/** - User, company, branch, brand management
- **auth/** - Login and authentication
- **crm/** - Customer relationship management
- **orders/** - Order creation and management
- **reports/** - Analytics and reporting
- **routes/** - Route planning and assignment
- **shared/** - Reusable components (tables, layouts, etc.)

## Database Schema

The database is managed through **Supabase migrations** in `supabase/migrations/`. Key tables include:

- **Authentication**: profiles, user_master_tbl
- **Master Data**: company_master_tbl, branch_master_tbl, brand_master_tbl, route_master_tbl
- **Customers**: customer_master_tbl, customer_address_tbl, customer_brand_mapping_tbl
- **Products**: product_master_tbl, product_price_tbl, pricelist_master_tbl
- **Orders**: sale_order_header_tbl, sale_order_detail_tbl, quick_order_tbl
- **Invoices**: sales_inv_hdr_tbl, sales_inv_dtl_tbl
- **Collections**: collection_detail_tbl
- **CRM**: crm_activity_tbl, crm_activity_history_tbl
- **Beat Planning**: beat_plan_visits_tbl, user_route_mapping_tbl
- **Inventory**: daily_stock_tbl
- **Analytics**: age_wise_outstanding_tbl, customer_brand_mapping_tbl

## Tech Stack

- **Frontend**: React 18, TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Routing**: React Router v6
- **Icons**: Lucide React

## Setup Instructions for New Bolt Instance

1. **Create new project** in Bolt.new
2. **Copy all files** maintaining the directory structure
3. **Set up Supabase**:
   - Create a new Supabase project
   - Update `.env` with your Supabase URL and keys:
     ```
     VITE_SUPABASE_URL=your_supabase_url
     VITE_SUPABASE_ANON_KEY=your_anon_key
     ```
4. **Run migrations** in order (use Supabase dashboard or CLI)
5. **Install dependencies**: `npm install`
6. **Run development server**: `npm run dev`
7. **Build for production**: `npm run build`

## Important Notes

- All migrations MUST be run in chronological order (by timestamp)
- The `.env` file is required and contains sensitive credentials
- Row Level Security (RLS) is enabled on all tables
- The system uses role-based access control (admin, manager, field_staff)
- GPS tracking is built into transactions
- All uploads include error logging and bulk reference tracking

## Build Commands

```bash
npm install          # Install dependencies
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run type-check   # Check TypeScript types
```
