# Code Patterns & Reference Guide

## 🎨 Common Code Patterns for Migration

This document provides reusable code patterns found throughout the application.

---

## 🔐 Authentication Patterns

### 1. Using Auth Context
```typescript
import { useAuth } from '../../contexts/AuthContext';

function MyComponent() {
  const { user, isAdmin } = useAuth();

  if (!user) {
    return <div>Loading...</div>;
  }

  // Use user data
  console.log(user.id, user.email, user.user_metadata);

  // Check admin access
  if (isAdmin()) {
    // Show admin features
  }
}
```

### 2. Protected Route Pattern (in App.tsx)
```typescript
<Route
  path="/route-path"
  element={
    <ProtectedRoute>
      <ComponentName />
    </ProtectedRoute>
  }
/>
```

### 3. Admin-Only Route Pattern
```typescript
<Route
  path="/admin-route"
  element={
    <AdminRoute>
      <AdminComponent />
    </AdminRoute>
  }
/>
```

---

## 🗄️ Supabase Query Patterns

### 1. Fetch All Records
```typescript
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .order('created_at', { ascending: false });

if (error) {
  console.error('Error:', error);
  return;
}
setRecords(data || []);
```

### 2. Fetch with Filter
```typescript
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .eq('column_name', value)
  .order('created_at', { ascending: false });
```

### 3. Fetch with Multiple Filters
```typescript
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .eq('status', 'active')
  .gte('date', startDate)
  .lte('date', endDate);
```

### 4. Fetch with Join (Foreign Key)
```typescript
const { data, error } = await supabase
  .from('orders')
  .select(`
    *,
    customer_master(customer_name, mobile_no),
    users(full_name)
  `)
  .order('created_at', { ascending: false });
```

### 5. Insert Single Record
```typescript
const { data, error } = await supabase
  .from('table_name')
  .insert({
    field1: value1,
    field2: value2,
    created_by: user.id,
    created_at: new Date().toISOString()
  })
  .select()
  .single();

if (error) {
  alert('Error: ' + error.message);
  return;
}
alert('Success!');
```

### 6. Insert Multiple Records (Bulk)
```typescript
const { data, error } = await supabase
  .from('table_name')
  .insert(arrayOfRecords)
  .select();

if (error) {
  console.error('Bulk insert error:', error);
}
```

### 7. Update Record
```typescript
const { error } = await supabase
  .from('table_name')
  .update({
    field1: newValue1,
    field2: newValue2,
    updated_at: new Date().toISOString()
  })
  .eq('id', recordId);

if (error) {
  alert('Error updating: ' + error.message);
  return;
}
alert('Updated successfully!');
```

### 8. Delete Record
```typescript
const { error } = await supabase
  .from('table_name')
  .delete()
  .eq('id', recordId);

if (error) {
  alert('Error deleting: ' + error.message);
  return;
}
alert('Deleted successfully!');
```

### 9. User-Specific Query
```typescript
const { user } = useAuth();

const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .eq('created_by', user.id)
  .order('created_at', { ascending: false });
```

### 10. Count Records
```typescript
const { count, error } = await supabase
  .from('table_name')
  .select('*', { count: 'exact', head: true })
  .eq('status', 'active');

console.log('Total records:', count);
```

### 11. Aggregate Query (Sum, Avg)
```typescript
const { data, error } = await supabase
  .from('orders')
  .select('total_amount.sum(), total_amount.avg()');

// For manual aggregation:
const { data } = await supabase.from('orders').select('total_amount');
const total = data?.reduce((sum, row) => sum + row.total_amount, 0);
```

### 12. Date Range Query
```typescript
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .gte('date_field', startDate)
  .lte('date_field', endDate);
```

---

## 📤 CSV Upload Pattern

### Complete CSV Upload Flow
```typescript
const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (event) => {
    const text = event.target?.result as string;
    const lines = text.split('\n');
    const headers = lines[0].split(',').map(h => h.trim());

    const records = [];
    const errors = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const values = line.split(',').map(v => v.trim());

      try {
        // Validate and parse data
        const record = {
          field1: values[0],
          field2: values[1],
          date_field: parseDate(values[2]), // Use dateParser utility
          created_by: user.id
        };

        // Validation
        if (!record.field1) {
          throw new Error('Field1 is required');
        }

        records.push(record);
      } catch (error) {
        // Log error with row data
        await logUploadError(
          'upload_type',
          error.message,
          line,
          user.id
        );
        errors.push({ row: i, error: error.message });
      }
    }

    // Bulk insert valid records
    if (records.length > 0) {
      const { error } = await supabase
        .from('table_name')
        .insert(records);

      if (error) {
        alert('Upload error: ' + error.message);
      } else {
        alert(`Success! ${records.length} records uploaded. ${errors.length} errors.`);
      }
    }
  };

  reader.readAsText(file);
};
```

---

## 📊 DataTable Usage Pattern

### Basic DataTable Implementation
```typescript
import DataTable from '../shared/DataTable';

function MyListComponent() {
  const [data, setData] = useState([]);

  const columns = [
    { key: 'id', label: 'ID', sortable: true },
    { key: 'name', label: 'Name', sortable: true },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (row) => new Date(row.date).toLocaleDateString()
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <span className={`px-2 py-1 rounded ${
          row.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100'
        }`}>
          {row.status}
        </span>
      )
    }
  ];

  const handleEdit = (row) => {
    // Edit logic
  };

  const handleDelete = async (row) => {
    if (!confirm('Delete this record?')) return;

    const { error } = await supabase
      .from('table_name')
      .delete()
      .eq('id', row.id);

    if (!error) {
      fetchData(); // Refresh
    }
  };

  return (
    <DataTable
      columns={columns}
      data={data}
      searchable={true}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onView={(row) => console.log(row)}
    />
  );
}
```

---

## 📤 Export Functionality Pattern

### Using ShareExport Component
```typescript
import ShareExport from '../shared/ShareExport';

function MyReportComponent() {
  const [data, setData] = useState([]);

  const exportColumns = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: 'Name' },
    { key: 'amount', label: 'Amount' },
    { key: 'date', label: 'Date' }
  ];

  return (
    <div>
      <ShareExport
        data={data}
        filename="report_name"
        columns={exportColumns}
      />
      {/* Your data display */}
    </div>
  );
}
```

---

## 📍 GPS Location Capture Pattern

### Capture and Store GPS Location
```typescript
import { captureLocation, logGPSLocation } from '../../utils/gps';

async function handleSaveWithGPS() {
  // Get GPS coordinates
  const location = await captureLocation();

  // Save your main record
  const { data: record, error } = await supabase
    .from('table_name')
    .insert({
      // your fields
      created_by: user.id
    })
    .select()
    .single();

  if (!error && location) {
    // Log GPS location
    await logGPSLocation(
      user.id,
      'action_type', // e.g., 'order_create', 'collection_add'
      record.id,
      location.latitude,
      location.longitude
    );
  }
}
```

---

## 📝 Form Pattern with State

### Standard Form Component
```typescript
function MyFormComponent() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    field1: '',
    field2: '',
    field3: ''
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('table_name')
        .insert({
          ...formData,
          created_by: user.id,
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      alert('Success!');
      setFormData({ field1: '', field2: '', field3: '' }); // Reset
    } catch (error) {
      alert('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        type="text"
        name="field1"
        value={formData.field1}
        onChange={handleChange}
        className="w-full px-3 py-2 border rounded"
        required
      />
      <button
        type="submit"
        disabled={loading}
        className="px-4 py-2 bg-blue-600 text-white rounded"
      >
        {loading ? 'Saving...' : 'Save'}
      </button>
    </form>
  );
}
```

---

## 🎨 Common UI Patterns

### 1. Loading Spinner
```typescript
{loading && (
  <div className="flex justify-center py-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
  </div>
)}
```

### 2. Empty State
```typescript
{data.length === 0 && !loading && (
  <div className="text-center py-12 text-gray-500">
    <Icon className="h-12 w-12 mx-auto mb-4 text-gray-400" />
    <p>No records found</p>
  </div>
)}
```

### 3. Error Message
```typescript
{error && (
  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
    {error}
  </div>
)}
```

### 4. Success Message
```typescript
{success && (
  <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
    {success}
  </div>
)}
```

### 5. Modal Pattern
```typescript
{showModal && (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Modal Title</h3>
        <button onClick={() => setShowModal(false)}>
          <X className="h-5 w-5" />
        </button>
      </div>
      {/* Modal content */}
      <div className="flex justify-end gap-2 mt-4">
        <button
          onClick={() => setShowModal(false)}
          className="px-4 py-2 border rounded hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          onClick={handleAction}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Confirm
        </button>
      </div>
    </div>
  </div>
)}
```

### 6. Card Layout
```typescript
<div className="bg-white rounded-lg shadow-md p-6">
  <h3 className="text-lg font-semibold mb-4">Card Title</h3>
  {/* Card content */}
</div>
```

### 7. Stats Card
```typescript
<div className="bg-white rounded-lg shadow p-6">
  <div className="flex items-center justify-between">
    <div>
      <p className="text-sm text-gray-600">Label</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
    <Icon className="h-12 w-12 text-blue-600" />
  </div>
</div>
```

### 8. Search Input
```typescript
<div className="relative">
  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
  <input
    type="text"
    placeholder="Search..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    className="pl-10 pr-4 py-2 border rounded-lg w-full focus:ring-2 focus:ring-blue-500"
  />
</div>
```

### 9. Date Range Filter
```typescript
<div className="flex gap-4">
  <input
    type="date"
    value={startDate}
    onChange={(e) => setStartDate(e.target.value)}
    className="px-3 py-2 border rounded"
  />
  <input
    type="date"
    value={endDate}
    onChange={(e) => setEndDate(e.target.value)}
    className="px-3 py-2 border rounded"
  />
  <button
    onClick={handleFilter}
    className="px-4 py-2 bg-blue-600 text-white rounded"
  >
    Filter
  </button>
</div>
```

### 10. Action Buttons Group
```typescript
<div className="flex gap-2">
  <button
    onClick={handleEdit}
    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
    title="Edit"
  >
    <Edit2 className="h-4 w-4" />
  </button>
  <button
    onClick={handleDelete}
    className="p-2 text-red-600 hover:bg-red-50 rounded"
    title="Delete"
  >
    <Trash2 className="h-4 w-4" />
  </button>
  <button
    onClick={handleView}
    className="p-2 text-gray-600 hover:bg-gray-50 rounded"
    title="View"
  >
    <Eye className="h-4 w-4" />
  </button>
</div>
```

---

## 📊 Report Filter Pattern

### Standard Report with Date Filter
```typescript
function MyReportComponent() {
  const [startDate, setStartDate] = useState(
    new Date(new Date().setDate(1)).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('table_name')
        .select('*')
        .gte('date_field', startDate)
        .lte('date_field', endDate)
        .order('date_field', { ascending: false });

      if (error) throw error;
      setData(data || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  return (
    <div className="p-6">
      <PageHeader title="Report Name" />

      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 border rounded"
            />
          </div>
          <button
            onClick={fetchReport}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {loading ? 'Loading...' : 'Apply Filter'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="font-semibold">Results</h3>
          <ShareExport data={data} filename="report" columns={[]} />
        </div>
        <DataTable columns={[]} data={data} searchable={true} />
      </div>
    </div>
  );
}
```

---

## 🔄 useEffect Patterns

### 1. Fetch on Mount
```typescript
useEffect(() => {
  fetchData();
}, []);
```

### 2. Fetch with Dependency
```typescript
useEffect(() => {
  if (userId) {
    fetchUserData(userId);
  }
}, [userId]);
```

### 3. Cleanup Pattern
```typescript
useEffect(() => {
  const subscription = supabase
    .channel('table_changes')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'table_name'
    }, (payload) => {
      fetchData();
    })
    .subscribe();

  return () => {
    subscription.unsubscribe();
  };
}, []);
```

---

## 🎯 Select Dropdown Pattern

### Dropdown from Supabase Table
```typescript
function MyComponent() {
  const [options, setOptions] = useState([]);
  const [selectedValue, setSelectedValue] = useState('');

  useEffect(() => {
    fetchOptions();
  }, []);

  const fetchOptions = async () => {
    const { data } = await supabase
      .from('table_name')
      .select('id, name')
      .order('name');
    setOptions(data || []);
  };

  return (
    <select
      value={selectedValue}
      onChange={(e) => setSelectedValue(e.target.value)}
      className="px-3 py-2 border rounded w-full"
    >
      <option value="">Select...</option>
      {options.map(option => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  );
}
```

---

## 🖼️ Image Upload Pattern

### Image Upload to Supabase Storage
```typescript
const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    // Upload to Supabase Storage
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `folder/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('bucket-name')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    // Get public URL
    const { data } = supabase.storage
      .from('bucket-name')
      .getPublicUrl(filePath);

    const imageUrl = data.publicUrl;

    // Save URL to database
    const { error } = await supabase
      .from('table_name')
      .update({ image_url: imageUrl })
      .eq('id', recordId);

    if (error) throw error;

    alert('Image uploaded successfully!');
  } catch (error) {
    alert('Upload error: ' + error.message);
  }
};
```

---

## 🔢 Number Formatting

### Currency Format
```typescript
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(amount);
};

// Usage
<p>{formatCurrency(12345.67)}</p> // ₹12,345.67
```

### Number Format
```typescript
const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-IN').format(num);
};

// Usage
<p>{formatNumber(1234567)}</p> // 12,34,567
```

---

## 📅 Date Formatting

### Common Date Formats
```typescript
// Format: DD/MM/YYYY
const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB');
};

// Format: DD MMM YYYY (e.g., 20 Dec 2024)
const formatDateLong = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

// Format: DD/MM/YYYY HH:MM
const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
```

---

## 🎨 Tailwind CSS Common Classes

### Layout
```css
/* Container */
.container mx-auto px-4

/* Flexbox */
.flex items-center justify-between gap-4

/* Grid */
.grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6

/* Spacing */
.p-6 /* padding */
.m-4 /* margin */
.space-y-4 /* vertical spacing between children */
.gap-4 /* gap in flex/grid */
```

### Components
```css
/* Button Primary */
.px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:ring-2 focus:ring-blue-500

/* Button Secondary */
.px-4 py-2 border border-gray-300 rounded hover:bg-gray-50

/* Input */
.w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500

/* Card */
.bg-white rounded-lg shadow-md p-6

/* Badge */
.px-2 py-1 text-xs rounded-full bg-green-100 text-green-800
```

---

## 🔍 Search & Filter Pattern

### Client-Side Search
```typescript
const [searchTerm, setSearchTerm] = useState('');
const [allData, setAllData] = useState([]);

const filteredData = allData.filter(item =>
  item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
  item.code.toLowerCase().includes(searchTerm.toLowerCase())
);
```

### Server-Side Search (Supabase)
```typescript
const { data, error } = await supabase
  .from('table_name')
  .select('*')
  .ilike('name', `%${searchTerm}%`);
```

---

## ✅ Validation Patterns

### Form Validation
```typescript
const validateForm = () => {
  const errors = [];

  if (!formData.field1.trim()) {
    errors.push('Field 1 is required');
  }

  if (formData.email && !formData.email.includes('@')) {
    errors.push('Invalid email format');
  }

  if (formData.amount && formData.amount < 0) {
    errors.push('Amount must be positive');
  }

  return errors;
};

const handleSubmit = (e) => {
  e.preventDefault();

  const errors = validateForm();
  if (errors.length > 0) {
    alert(errors.join('\n'));
    return;
  }

  // Proceed with submission
};
```

---

## 📱 Responsive Design Patterns

### Responsive Grid
```tsx
<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
  {/* Cards */}
</div>
```

### Hide on Mobile
```tsx
<div className="hidden md:block">
  {/* Desktop only content */}
</div>
```

### Show on Mobile
```tsx
<div className="block md:hidden">
  {/* Mobile only content */}
</div>
```

---

## 🎭 Icon Usage (Lucide React)

### Common Icons
```typescript
import {
  Home, Users, Package, ShoppingCart, FileText, DollarSign,
  MapPin, Calendar, BarChart3, Settings, LogOut, Plus,
  Edit2, Trash2, Eye, Search, Filter, Download, Share2,
  Upload, X, Check, AlertCircle, ChevronDown, Menu
} from 'lucide-react';

// Usage
<Home className="h-5 w-5 text-gray-600" />
```

---

**Document Version:** 1.0
**Last Updated:** December 20, 2024
**Purpose:** Quick reference for common patterns during migration
