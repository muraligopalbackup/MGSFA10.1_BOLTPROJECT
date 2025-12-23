import { useState } from 'react';
import { Upload, Download, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import PageHeader from '../shared/PageHeader';
import { logUploadError, generateUploadReference } from '../../utils/uploadErrorLogger';

export default function CustomerUpload() {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ success: number; failed: number; errors: string[] } | null>(null);

  const columnMapping: Record<string, string> = {
    'customer_code': 'customer_code',
    'customer code': 'customer_code',
    'code': 'customer_code',
    'customer_name': 'customer_name',
    'customer name': 'customer_name',
    'name': 'customer_name',
    'contact_person': 'contact_person',
    'contact person': 'contact_person',
    'contact': 'contact_person',
    'mobile_no': 'mobile_no',
    'mobile no': 'mobile_no',
    'mobile': 'mobile_no',
    'phone': 'mobile_no',
    'email': 'email',
    'gstin': 'gstin',
    'gst_no': 'gstin',
    'gst no': 'gstin',
    'gst': 'gstin',
    'pan_no': 'pan_no',
    'pan no': 'pan_no',
    'pan': 'pan_no',
    'customer_type': 'customer_type',
    'customer type': 'customer_type',
    'type': 'customer_type',
    'credit_limit': 'credit_limit',
    'credit limit': 'credit_limit',
    'credit_days': 'credit_days',
    'credit days': 'credit_days',
    'address_line1': 'address_line1',
    'address line1': 'address_line1',
    'billing_address_1': 'address_line1',
    'billing address 1': 'address_line1',
    'address1': 'address_line1',
    'address 1': 'address_line1',
    'address_line2': 'address_line2',
    'address line2': 'address_line2',
    'billing_address_2': 'address_line2',
    'billing address 2': 'address_line2',
    'address2': 'address_line2',
    'address 2': 'address_line2',
    'address_line3': 'address_line3',
    'address line3': 'address_line3',
    'billing_address_3': 'address_line3',
    'billing address 3': 'address_line3',
    'address3': 'address_line3',
    'address 3': 'address_line3',
    'city': 'city',
    'billing_city': 'city',
    'billing city': 'city',
    'state': 'state',
    'billing_state': 'state',
    'billing state': 'state',
    'district': 'state',
    'pincode': 'pincode',
    'pin_code': 'pincode',
    'pin code': 'pincode',
    'pin': 'pincode',
    'billing_pincode': 'pincode',
    'billing pincode': 'pincode',
    'owner_name': 'owner_name',
    'owner name': 'owner_name',
    'owner': 'owner_name',
    'latitude': 'latitude',
    'lat': 'latitude',
    'longitude': 'longitude',
    'lng': 'longitude',
    'long': 'longitude',
    'price_list': 'price_list',
    'price list': 'price_list',
    'is_active': 'is_active',
    'active': 'is_active',
    'status': 'is_active'
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'text/csv') {
      setFile(selectedFile);
      setResult(null);
    } else {
      alert('Please select a valid CSV file');
    }
  };

  const parseCSV = (text: string): any[] => {
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const mappedHeaders = headers.map(h => columnMapping[h] || h);

    return lines.slice(1).map((line, index) => {
      const values = line.split(',').map(v => v.trim());
      const row: any = { _lineNumber: index + 2 };

      mappedHeaders.forEach((header, i) => {
        if (values[i] !== undefined && values[i] !== '') {
          row[header] = values[i];
        }
      });

      return row;
    });
  };

  const handleUpload = async () => {
    if (!file || !user) return;

    setUploading(true);
    setResult(null);

    try {
      const text = await file.text();
      const rows = parseCSV(text);

      if (rows.length === 0) {
        throw new Error('No valid data found in CSV');
      }

      const bulkUploadRef = generateUploadReference('customer_upload');
      console.log(`🚀 Starting customer upload with reference: ${bulkUploadRef}`);
      console.log(`📊 Total rows to process: ${rows.length}`);
      console.log(`👤 User ID: ${user.id}`);

      let successCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      for (const row of rows) {
        try {
          console.log(`Processing row ${row._lineNumber}:`, row);

          if (!row.customer_code || !row.customer_name) {
            throw new Error(`Missing required fields: customer_code or customer_name`);
          }

          const { data: existing, error: selectError } = await supabase
            .from('customer_master_tbl')
            .select('id')
            .eq('customer_code', row.customer_code)
            .maybeSingle();

          if (selectError) {
            throw new Error(`Database query error: ${selectError.message}`);
          }

          const customerData: any = {
            contact_person: row.contact_person || null,
            mobile_no: row.mobile_no || null,
            email: row.email || null,
            gstin: row.gstin || null,
            pan_no: row.pan_no || null,
            customer_type: row.customer_type || null,
            credit_limit: row.credit_limit ? parseFloat(row.credit_limit) : null,
            credit_days: row.credit_days ? parseInt(row.credit_days) : null,
            address_line1: row.address_line1 || null,
            address_line2: row.address_line2 || null,
            address_line3: row.address_line3 || null,
            city: row.city || null,
            state: row.state || null,
            pincode: row.pincode || null,
            owner_name: row.owner_name || null,
            latitude: row.latitude ? parseFloat(row.latitude) : null,
            longitude: row.longitude ? parseFloat(row.longitude) : null,
            price_list: row.price_list || null,
            is_active: row.is_active !== undefined ? (row.is_active === 'true' || row.is_active === '1' || row.is_active === true) : true,
            bulk_upload_ref: bulkUploadRef,
            updated_at: new Date().toISOString()
          };

          let dbError = null;

          if (existing) {
            console.log(`Updating existing customer ${row.customer_code}`);
            const { error } = await supabase
              .from('customer_master_tbl')
              .update(customerData)
              .eq('id', existing.id);

            dbError = error;
          } else {
            console.log(`Inserting new customer ${row.customer_code}`);
            customerData.customer_code = row.customer_code;
            customerData.customer_name = row.customer_name;
            customerData.created_by = user.id;
            customerData.created_at = new Date().toISOString();

            const { error } = await supabase
              .from('customer_master_tbl')
              .insert([customerData]);

            dbError = error;
          }

          if (dbError) {
            const detailedError = `Database operation failed: ${dbError.message}${dbError.code ? ` (Code: ${dbError.code})` : ''}${dbError.details ? ` - ${dbError.details}` : ''}${dbError.hint ? ` Hint: ${dbError.hint}` : ''}`;
            throw new Error(detailedError);
          }

          successCount++;
          console.log(`✅ Successfully processed row ${row._lineNumber}`);
        } catch (error: any) {
          failedCount++;
          const errorMsg = `Line ${row._lineNumber}: ${error.message}`;
          errors.push(errorMsg);

          console.error(`❌ Error processing row ${row._lineNumber}:`, {
            error: error.message,
            row
          });

          await logUploadError(
            bulkUploadRef,
            'Customer Upload',
            row._lineNumber,
            error.message,
            row,
            user.id
          );
        }
      }

      console.log(`📈 Upload completed:`, {
        bulkUploadRef,
        success: successCount,
        failed: failedCount,
        total: rows.length
      });

      setResult({ success: successCount, failed: failedCount, errors });
    } catch (error: any) {
      console.error('❌ Upload process failed:', error);
      alert(`Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = () => {
    const headers = [
      'customer_code',
      'customer_name',
      'contact_person',
      'mobile_no',
      'email',
      'gstin',
      'pan_no',
      'customer_type',
      'credit_limit',
      'credit_days',
      'address_line1',
      'address_line2',
      'address_line3',
      'city',
      'state',
      'pincode',
      'owner_name',
      'latitude',
      'longitude',
      'price_list',
      'is_active'
    ];

    const sampleData = [
      'CUST001',
      'ABC Traders',
      'John Doe',
      '9876543210',
      'john@abctraders.com',
      '29ABCDE1234F1Z5',
      'ABCDE1234F',
      'Retailer',
      '100000',
      '30',
      '123 Main Street',
      'Near Bus Stand',
      'Landmark: Old Post Office',
      'Mumbai',
      'Maharashtra',
      '400001',
      'John Doe',
      '19.0760',
      '72.8777',
      'RRP',
      'true'
    ];

    const csvContent = headers.join(',') + '\n' + sampleData.join(',');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'customer_upload_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Customer Upload"
        description="Upload customer data from CSV file"
      />

      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="mb-6">
          <button
            onClick={downloadTemplate}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <Download className="w-4 h-4" />
            Download Template
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select CSV File
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {file && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                Selected file: <span className="font-medium">{file.name}</span>
              </p>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Uploading...' : 'Upload Customers'}
          </button>
        </div>

        {result && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-medium">Success: {result.success}</span>
              </div>
              {result.failed > 0 && (
                <div className="flex items-center gap-2 text-red-600">
                  <AlertCircle className="w-5 h-5" />
                  <span className="font-medium">Failed: {result.failed}</span>
                </div>
              )}
            </div>

            {result.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h3 className="font-medium text-red-800 mb-2">Errors:</h3>
                <ul className="text-sm text-red-700 space-y-1 max-h-60 overflow-y-auto">
                  {result.errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 bg-gray-50 rounded-lg p-4">
          <h3 className="font-medium text-gray-900 mb-2">Instructions:</h3>
          <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
            <li>Download the template CSV file to see the required format</li>
            <li>Required fields: customer_code, customer_name</li>
            <li>For existing customers (matching customer_code), all fields except customer_code and customer_name will be updated</li>
            <li>For new customers, all fields including customer_code and customer_name will be inserted</li>
            <li>The system will skip rows with missing required fields</li>
            <li>Use true/false or 1/0 for is_active field</li>
            <li>Valid price_list values: DP, SC, RRP, ST</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
