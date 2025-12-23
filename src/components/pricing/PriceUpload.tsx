import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle, X } from 'lucide-react';
import { logUploadError, generateUploadReference } from '../../utils/uploadErrorLogger';

interface UploadResult {
  success: number;
  failed: number;
  errors: string[];
  referenceNo: string;
}

export default function PriceUpload() {
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [showResult, setShowResult] = useState(false);

  const downloadTemplate = () => {
    const headers = ['product_code', 'price_list', 'mrp', 'unit_price', 'price', 'discount_percentage', 'effective_from', 'effective_to', 'is_active'];
    const sampleData = [
      ['PROD001', 'DP', '150.00', '120.00', '100.00', '5.00', '2024-01-01', '2024-12-31', 'true'],
      ['PROD002', 'SC', '200.00', '170.00', '150.00', '10.00', '2024-01-01', '', 'true'],
      ['PROD003', 'RRP', '300.00', '250.00', '225.00', '0.00', '', '', 'true'],
    ];

    const csvContent = [
      headers.join(','),
      ...sampleData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'price_upload_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      alert('Please upload a CSV file');
      return;
    }

    setUploading(true);
    setResult(null);
    setShowResult(false);

    try {
      const text = await file.text();
      const lines = text.split('\n').filter(line => line.trim());

      if (lines.length < 2) {
        alert('CSV file is empty or invalid');
        setUploading(false);
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const requiredHeaders = ['product_code', 'price_list', 'mrp', 'unit_price', 'price'];

      const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
      if (missingHeaders.length > 0) {
        alert(`Missing required columns: ${missingHeaders.join(', ')}`);
        setUploading(false);
        return;
      }

      const referenceNo = generateUploadReference('Price Upload');

      const uploadResult: UploadResult = {
        success: 0,
        failed: 0,
        errors: [],
        referenceNo: referenceNo,
      };

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        try {
          const values = line.split(',').map(v => v.trim());
          const rowData: any = {};

          headers.forEach((header, index) => {
            rowData[header] = values[index] || '';
          });

          const productCode = rowData.product_code;
          if (!productCode) {
            const errorMsg = `Row ${i + 1}: Missing product code`;
            uploadResult.failed++;
            uploadResult.errors.push(errorMsg);
            await logUploadError(referenceNo, 'Price Upload', i + 1, errorMsg, rowData, user?.id);
            continue;
          }

          const { data: productData, error: productError } = await supabase
            .from('product_master_tbl')
            .select('id')
            .eq('product_code', productCode)
            .eq('is_active', true)
            .maybeSingle();

          if (productError || !productData) {
            const errorMsg = `Row ${i + 1}: Product ${productCode} not found`;
            uploadResult.failed++;
            uploadResult.errors.push(errorMsg);
            await logUploadError(referenceNo, 'Price Upload', i + 1, errorMsg, rowData, user?.id);
            continue;
          }

          const priceList = rowData.price_list?.toUpperCase() || 'DP';
          if (!['DP', 'SC', 'RRP', 'ST'].includes(priceList)) {
            const errorMsg = `Row ${i + 1}: Invalid price_list for ${productCode}. Must be DP, SC, RRP, or ST`;
            uploadResult.failed++;
            uploadResult.errors.push(errorMsg);
            await logUploadError(referenceNo, 'Price Upload', i + 1, errorMsg, rowData, user?.id);
            continue;
          }

          const mrp = parseFloat(rowData.mrp);
          if (isNaN(mrp) || mrp <= 0) {
            const errorMsg = `Row ${i + 1}: Invalid MRP for ${productCode}`;
            uploadResult.failed++;
            uploadResult.errors.push(errorMsg);
            await logUploadError(referenceNo, 'Price Upload', i + 1, errorMsg, rowData, user?.id);
            continue;
          }

          const unitPrice = parseFloat(rowData.unit_price);
          if (isNaN(unitPrice) || unitPrice <= 0) {
            const errorMsg = `Row ${i + 1}: Invalid unit_price for ${productCode}`;
            uploadResult.failed++;
            uploadResult.errors.push(errorMsg);
            await logUploadError(referenceNo, 'Price Upload', i + 1, errorMsg, rowData, user?.id);
            continue;
          }

          const price = parseFloat(rowData.price);
          if (isNaN(price) || price <= 0) {
            const errorMsg = `Row ${i + 1}: Invalid price for ${productCode}`;
            uploadResult.failed++;
            uploadResult.errors.push(errorMsg);
            await logUploadError(referenceNo, 'Price Upload', i + 1, errorMsg, rowData, user?.id);
            continue;
          }

          const priceData: any = {
            product_id: productData.id,
            price_list: priceList,
            mrp: mrp,
            unit_price: unitPrice,
            price: price,
            discount_percentage: parseFloat(rowData.discount_percentage || '0'),
            effective_from: rowData.effective_from || null,
            effective_to: rowData.effective_to || null,
            is_active: rowData.is_active?.toLowerCase() === 'true' || rowData.is_active === '1',
          };

          const { data: existingPrice } = await supabase
            .from('product_price_tbl')
            .select('id')
            .eq('product_id', productData.id)
            .eq('price_list', priceList)
            .maybeSingle();

          if (existingPrice) {
            const { error } = await supabase
              .from('product_price_tbl')
              .update(priceData)
              .eq('id', existingPrice.id);

            if (error) {
              const errorMsg = `Row ${i + 1}: Failed to update ${productCode} - ${error.message}`;
              uploadResult.failed++;
              uploadResult.errors.push(errorMsg);
              await logUploadError(referenceNo, 'Price Upload', i + 1, errorMsg, rowData, user?.id);
            } else {
              uploadResult.success++;
            }
          } else {
            const { error } = await supabase
              .from('product_price_tbl')
              .insert([priceData]);

            if (error) {
              const errorMsg = `Row ${i + 1}: Failed to insert ${productCode} - ${error.message}`;
              uploadResult.failed++;
              uploadResult.errors.push(errorMsg);
              await logUploadError(referenceNo, 'Price Upload', i + 1, errorMsg, rowData, user?.id);
            } else {
              uploadResult.success++;
            }
          }
        } catch (error: any) {
          const errorMsg = `Row ${i + 1}: ${error.message}`;
          uploadResult.failed++;
          uploadResult.errors.push(errorMsg);
          await logUploadError(referenceNo, 'Price Upload', i + 1, errorMsg, {}, user?.id);
        }
      }

      setResult(uploadResult);
      setShowResult(true);
      event.target.value = '';
    } catch (error) {
      console.error('Error processing file:', error);
      alert('Error processing file. Please check the format and try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800">Price Upload</h1>
        <p className="text-slate-600 mt-1">Bulk upload product prices using CSV file</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Download className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800">Step 1: Download Template</h3>
              <p className="text-sm text-slate-600">Get the CSV template with sample data</p>
            </div>
          </div>

          <button
            onClick={downloadTemplate}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
          >
            <Download className="w-5 h-5" />
            Download Template
          </button>

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="font-semibold text-blue-900 mb-2">Template Columns:</h4>
            <ul className="space-y-1 text-sm text-blue-800">
              <li>• <span className="font-medium">product_code</span> (required) - Product code</li>
              <li>• <span className="font-medium">price_list</span> (required) - DP, SC, or RRP</li>
              <li>• <span className="font-medium">mrp</span> (required) - Maximum Retail Price</li>
              <li>• <span className="font-medium">unit_price</span> (required) - Unit price</li>
              <li>• <span className="font-medium">price</span> (required) - Selling price</li>
              <li>• <span className="font-medium">discount_percentage</span> (optional) - Discount percentage</li>
              <li>• <span className="font-medium">effective_from</span> (optional) - Start date (YYYY-MM-DD)</li>
              <li>• <span className="font-medium">effective_to</span> (optional) - End date (YYYY-MM-DD)</li>
              <li>• <span className="font-medium">is_active</span> (optional) - true or false</li>
            </ul>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Upload className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800">Step 2: Upload File</h3>
              <p className="text-sm text-slate-600">Upload your filled CSV file</p>
            </div>
          </div>

          <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center">
            <FileSpreadsheet className="w-16 h-16 mx-auto mb-4 text-slate-400" />
            <p className="text-slate-700 font-medium mb-2">
              {uploading ? 'Uploading prices...' : 'Choose a CSV file to upload'}
            </p>
            <p className="text-sm text-slate-500 mb-4">
              CSV files only. Maximum 1000 rows recommended.
            </p>
            <label className="inline-flex items-center gap-2 px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition cursor-pointer">
              <Upload className="w-5 h-5" />
              {uploading ? 'Processing...' : 'Select File'}
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>

          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-yellow-800">
                <p className="font-semibold mb-1">Important Notes:</p>
                <ul className="space-y-1">
                  <li>• Product codes must exist in the system</li>
                  <li>• Price list must be DP, SC, or RRP</li>
                  <li>• If a price already exists for the product and price list, it will be updated</li>
                  <li>• Invalid rows will be skipped with error messages</li>
                  <li>• All prices are in INR (₹)</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showResult && result && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-amazon-500 to-amazon-600 px-6 py-4 rounded-t-xl flex items-center justify-between sticky top-0">
              <div>
                <h3 className="text-xl font-semibold text-white">Upload Results</h3>
                <p className="text-sm text-amazon-100 mt-1">Reference: {result.referenceNo}</p>
              </div>
              <button
                onClick={() => setShowResult(false)}
                className="text-white hover:text-amazon-100"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-blue-800">
                  <span className="font-semibold">Upload Reference:</span> {result.referenceNo}
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  All errors have been logged with this reference number for tracking.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                    <div>
                      <p className="text-2xl font-bold text-green-700">{result.success}</p>
                      <p className="text-sm text-green-600">Successful</p>
                    </div>
                  </div>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-8 h-8 text-red-600" />
                    <div>
                      <p className="text-2xl font-bold text-red-700">{result.failed}</p>
                      <p className="text-sm text-red-600">Failed</p>
                    </div>
                  </div>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h4 className="font-semibold text-red-900 mb-3">Error Details:</h4>
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {result.errors.map((error, index) => (
                      <div key={index} className="text-sm text-red-700 flex items-start gap-2">
                        <span className="text-red-500 mt-0.5">•</span>
                        <span>{error}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowResult(false);
                    window.location.href = '/price-entry';
                  }}
                  className="flex-1 px-4 py-3 bg-amazon-500 text-white rounded-lg hover:bg-amazon-600 transition"
                >
                  View All Prices
                </button>
                <button
                  onClick={() => setShowResult(false)}
                  className="px-6 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
