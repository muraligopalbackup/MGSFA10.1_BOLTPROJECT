import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { FileUp, Download, Upload, AlertCircle } from 'lucide-react';
import { parseDDMMYYYY } from '../../utils/dateParser';

export default function InvoiceUpload() {
  const { user } = useAuth();
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMode, setUploadMode] = useState<'insert' | 'upsert'>('insert');
  const [uploadResult, setUploadResult] = useState<{
    success: number;
    failed: number;
    reference: string;
    errors: string[];
  } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const downloadTemplate = () => {
    const headers = [
      'invoice_no',
      'invoice_date',
      'order_no',
      'branch_name',
      'customer_name',
      'product_name',
      'quantity',
      'unit_rate',
      'disc_percentage',
      'taxable_value',
      'gst_rate',
      'inclusive_tax_amt'
    ];
    const csvContent = headers.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'invoice_upload_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const generateBulkUploadRef = () => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(10000 + Math.random() * 90000);
    return `BU-${dateStr}-${randomNum}`;
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      alert('Please select a CSV file');
      return;
    }

    setUploading(true);
    setUploadResult(null);
    setUploadProgress(null);

    const beforeUnloadHandler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', beforeUnloadHandler);

    try {
      const text = await bulkFile.text();
      const lines = text.split('\n');

      const bulkRef = generateBulkUploadRef();
      let successCount = 0;
      let failedCount = 0;
      const errors: string[] = [];
      const errorRecords = [];

      const invoiceGroups: { [key: string]: any[] } = {};

      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;

        const values = lines[i].split(',').map(v => v.trim());
        const [
          invoiceNo,
          invoiceDate,
          orderNo,
          branchName,
          customerName,
          productName,
          quantity,
          unitRate,
          discPercentage,
          taxableValue,
          gstRate,
          inclusiveTaxAmt
        ] = values;

        if (!invoiceNo || !customerName || !productName) {
          const errorMsg = `Missing required fields (invoice_no, customer_name, or product_name)`;
          errors.push(`Line ${i + 1}: ${errorMsg}`);
          errorRecords.push({
            reference_no: bulkRef,
            screen_name: 'Invoice Upload',
            row_number: i + 1,
            error_message: errorMsg,
            row_data: { invoice_no: invoiceNo, customer_name: customerName, product_name: productName },
          });
          failedCount++;
          continue;
        }

        const parsedDate = invoiceDate ? parseDDMMYYYY(invoiceDate) : null;
        if (invoiceDate && !parsedDate) {
          const errorMsg = `Invalid date format. Expected DD-MM-YYYY, got "${invoiceDate}"`;
          errors.push(`Line ${i + 1}: ${errorMsg}`);
          errorRecords.push({
            reference_no: bulkRef,
            screen_name: 'Invoice Upload',
            row_number: i + 1,
            error_message: errorMsg,
            row_data: { invoice_no: invoiceNo, invoice_date: invoiceDate },
          });
          failedCount++;
          continue;
        }

        const discPct = parseFloat(discPercentage) || 0;
        if (discPct < 0 || discPct > 100) {
          const errorMsg = `Discount percentage must be between 0 and 100, got ${discPct}`;
          errors.push(`Line ${i + 1}: ${errorMsg}`);
          errorRecords.push({
            reference_no: bulkRef,
            screen_name: 'Invoice Upload',
            row_number: i + 1,
            error_message: errorMsg,
            row_data: { invoice_no: invoiceNo, disc_percentage: discPercentage },
          });
          failedCount++;
          continue;
        }

        const gstRateValue = parseFloat(gstRate) || 0;
        const validGstRates = [0, 0.1, 5, 12, 18, 28];
        if (!validGstRates.includes(gstRateValue)) {
          const errorMsg = `GST rate must be one of: 0, 0.1, 5, 12, 18, 28 - got ${gstRateValue}`;
          errors.push(`Line ${i + 1}: ${errorMsg}`);
          errorRecords.push({
            reference_no: bulkRef,
            screen_name: 'Invoice Upload',
            row_number: i + 1,
            error_message: errorMsg,
            row_data: { invoice_no: invoiceNo, gst_rate: gstRate },
          });
          failedCount++;
          continue;
        }

        if (!invoiceGroups[invoiceNo]) {
          invoiceGroups[invoiceNo] = [];
        }

        invoiceGroups[invoiceNo].push({
          invoiceDate: parsedDate,
          orderNo,
          branchName,
          customerName,
          productName,
          quantity: parseFloat(quantity) || 0,
          unitRate: parseFloat(unitRate) || 0,
          discPercentage: discPct,
          taxableValue: parseFloat(taxableValue) || 0,
          gstRate: gstRateValue,
          inclusiveTaxAmt: parseFloat(inclusiveTaxAmt) || 0,
        });
      }

      const invoiceEntries = Object.entries(invoiceGroups);
      const totalInvoices = invoiceEntries.length;
      let processedInvoices = 0;

      for (const [invoiceNo, items] of invoiceEntries) {
        processedInvoices++;
        setUploadProgress({ current: processedInvoices, total: totalInvoices });

        try {
          const firstItem = items[0];

          let customerData = await supabase
            .from('customer_master_tbl')
            .select('id')
            .ilike('customer_name', firstItem.customerName)
            .maybeSingle()
            .then(res => res.data);

          if (!customerData) {
            const { data: defaultCustomer } = await supabase
              .from('customer_master_tbl')
              .select('id')
              .eq('customer_code', '0000')
              .maybeSingle();

            if (defaultCustomer) {
              customerData = defaultCustomer;
              const errorMsg = `Customer "${firstItem.customerName}" not found - using default customer (0000)`;
              errors.push(`Invoice ${invoiceNo}: ${errorMsg}`);
              errorRecords.push({
                reference_no: bulkRef,
                screen_name: 'Invoice Upload',
                row_number: 0,
                error_message: errorMsg,
                row_data: { invoice_no: invoiceNo, customer_name: firstItem.customerName, default_customer_used: '0000' },
              });
            } else {
              const errorMsg = `Customer "${firstItem.customerName}" not found and default customer (0000) is missing`;
              errors.push(`Invoice ${invoiceNo}: ${errorMsg}`);
              errorRecords.push({
                reference_no: bulkRef,
                screen_name: 'Invoice Upload',
                row_number: 0,
                error_message: errorMsg,
                row_data: { invoice_no: invoiceNo, customer_name: firstItem.customerName },
              });
              failedCount += items.length;
              continue;
            }
          }

          let branchId = null;
          if (firstItem.branchName) {
            const { data: branchData } = await supabase
              .from('branch_master_tbl')
              .select('id')
              .ilike('branch_name', firstItem.branchName)
              .maybeSingle();

            if (branchData) {
              branchId = branchData.id;
            }
          }

          let orderId = null;
          let fieldStaffId = null;
          let routeId = null;

          if (firstItem.orderNo) {
            const { data: orderData } = await supabase
              .from('sale_order_header_tbl')
              .select('id, created_by, route_id, field_staff_id')
              .eq('order_no', firstItem.orderNo)
              .maybeSingle();

            if (orderData) {
              orderId = orderData.id;
              fieldStaffId = orderData.field_staff_id || orderData.created_by;
              routeId = orderData.route_id;
            }
          }

          const totalAmount = items.reduce((sum, item) => sum + item.taxableValue, 0);
          const taxAmount = items.reduce((sum, item) => sum + item.inclusiveTaxAmt, 0);
          const netAmount = totalAmount + taxAmount;

          let invoiceHeader;

          if (uploadMode === 'insert') {
            const { data: newHeader, error: insertError } = await supabase
              .from('sales_inv_hdr_tbl')
              .insert([{
                invoice_no: invoiceNo,
                invoice_date: firstItem.invoiceDate || new Date().toISOString().split('T')[0],
                order_id: orderId,
                order_no: firstItem.orderNo || null,
                customer_id: customerData.id,
                branch_id: branchId,
                invoice_status: 'confirmed',
                total_amount: totalAmount,
                discount_amount: 0,
                tax_amount: taxAmount,
                net_amount: netAmount,
                created_by: user?.id,
                route_id: routeId,
                field_staff_id: fieldStaffId,
              }])
              .select()
              .single();

            if (insertError) throw insertError;
            invoiceHeader = newHeader;
          } else {
            const { data: existingInvoice } = await supabase
              .from('sales_inv_hdr_tbl')
              .select('id')
              .eq('invoice_no', invoiceNo)
              .maybeSingle();

            if (existingInvoice) {
              const { data: updatedHeader, error: updateError } = await supabase
                .from('sales_inv_hdr_tbl')
                .update({
                  invoice_date: firstItem.invoiceDate || new Date().toISOString().split('T')[0],
                  order_id: orderId,
                  order_no: firstItem.orderNo || null,
                  customer_id: customerData.id,
                  branch_id: branchId,
                  invoice_status: 'confirmed',
                  total_amount: totalAmount,
                  discount_amount: 0,
                  tax_amount: taxAmount,
                  net_amount: netAmount,
                  route_id: routeId,
                  field_staff_id: fieldStaffId,
                  updated_at: new Date().toISOString()
                })
                .eq('id', existingInvoice.id)
                .select()
                .single();

              if (updateError) throw updateError;
              invoiceHeader = updatedHeader;

              const { error: deleteError } = await supabase
                .from('sales_inv_dtl_tbl')
                .delete()
                .eq('invoice_id', existingInvoice.id);

              if (deleteError) throw deleteError;
            } else {
              const { data: newHeader, error: insertError } = await supabase
                .from('sales_inv_hdr_tbl')
                .insert([{
                  invoice_no: invoiceNo,
                  invoice_date: firstItem.invoiceDate || new Date().toISOString().split('T')[0],
                  order_id: orderId,
                  order_no: firstItem.orderNo || null,
                  customer_id: customerData.id,
                  branch_id: branchId,
                  invoice_status: 'confirmed',
                  total_amount: totalAmount,
                  discount_amount: 0,
                  tax_amount: taxAmount,
                  net_amount: netAmount,
                  created_by: user?.id,
                  route_id: routeId,
                  field_staff_id: fieldStaffId,
                }])
                .select()
                .single();

              if (insertError) throw insertError;
              invoiceHeader = newHeader;
            }
          }

          const detailLines = [];
          for (let lineNo = 0; lineNo < items.length; lineNo++) {
            const item = items[lineNo];

            let productData = await supabase
              .from('product_master_tbl')
              .select('id, brand_id, gst_rate')
              .ilike('product_name', item.productName)
              .maybeSingle()
              .then(res => res.data);

            if (!productData) {
              const miscProduct = await supabase
                .from('product_master_tbl')
                .select('id, brand_id, gst_rate')
                .ilike('product_name', 'MISC SALES')
                .maybeSingle()
                .then(res => res.data);

              if (miscProduct) {
                productData = miscProduct;
                const errorMsg = `Product "${item.productName}" not found, using MISC SALES instead`;
                errors.push(`Invoice ${invoiceNo}, Line ${lineNo + 1}: ${errorMsg}`);
                errorRecords.push({
                  reference_no: bulkRef,
                  screen_name: 'Invoice Upload',
                  row_number: lineNo + 1,
                  error_message: errorMsg,
                  row_data: { invoice_no: invoiceNo, product_name: item.productName, line_no: lineNo + 1 },
                });
              } else {
                const errorMsg = `Product "${item.productName}" not found and MISC SALES product is missing`;
                errors.push(`Invoice ${invoiceNo}, Line ${lineNo + 1}: ${errorMsg}`);
                errorRecords.push({
                  reference_no: bulkRef,
                  screen_name: 'Invoice Upload',
                  row_number: lineNo + 1,
                  error_message: errorMsg,
                  row_data: { invoice_no: invoiceNo, product_name: item.productName },
                });
                continue;
              }
            }

            const lineTotal = item.taxableValue + item.inclusiveTaxAmt;

            detailLines.push({
              invoice_id: invoiceHeader.id,
              line_no: lineNo + 1,
              product_id: productData.id,
              brand_id: productData.brand_id,
              quantity: item.quantity,
              unit_price: item.unitRate,
              discount_percentage: item.discPercentage,
              discount_amount: (item.unitRate * item.quantity * item.discPercentage) / 100,
              tax_percentage: item.gstRate || productData.gst_rate,
              tax_amount: item.inclusiveTaxAmt,
              line_total: lineTotal,
            });
          }

          if (detailLines.length > 0) {
            const { error: detailError } = await supabase
              .from('sales_inv_dtl_tbl')
              .insert(detailLines);

            if (detailError) throw detailError;
          }

          successCount += items.length;
        } catch (error: any) {
          console.error(`Error processing invoice ${invoiceNo}:`, error);
          const errorMsg = error.message || 'Unknown error';
          errors.push(`Invoice ${invoiceNo}: ${errorMsg}`);
          errorRecords.push({
            reference_no: bulkRef,
            screen_name: 'Invoice Upload',
            row_number: 0,
            error_message: `Invoice ${invoiceNo}: ${errorMsg}`,
            row_data: { invoice_no: invoiceNo },
          });
          failedCount += items.length;
        }
      }

      if (errorRecords.length > 0) {
        await supabase.from('upload_error_tbl').insert(errorRecords);
      }

      await supabase.from('bulk_upload_ref_tbl').insert([{
        reference_no: bulkRef,
        upload_type: 'invoices',
        total_records: successCount + failedCount,
        success_records: successCount,
        failed_records: failedCount,
        uploaded_by: user?.id,
        file_name: bulkFile.name,
        status: 'active',
      }]);

      setUploadResult({
        success: successCount,
        failed: failedCount,
        reference: bulkRef,
        errors,
      });
    } catch (error) {
      console.error('Error uploading invoices:', error);
      alert('Error uploading invoices. Please check your file format.');
    } finally {
      window.removeEventListener('beforeunload', beforeUnloadHandler);
      setUploading(false);
      setUploadProgress(null);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Invoice Bulk Upload</h1>
        <p className="text-slate-600">Upload multiple invoices from CSV file</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <FileUp className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Upload Invoice Data</h2>
              <p className="text-sm text-slate-600">Import invoices via CSV file</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-blue-900 mb-2">CSV Format:</h4>
              <p className="text-xs text-blue-800 font-mono mb-2">
                invoice_no, invoice_date, order_no, branch_name, customer_name, product_name, quantity, unit_rate, disc_percentage, taxable_value, gst_rate, inclusive_tax_amt
              </p>
              <ul className="text-xs text-blue-700 space-y-1">
                <li>• Multiple rows with same invoice_no will create 1 header + multiple detail lines</li>
                <li>• Field staff will be fetched from the order if order_no is provided</li>
                <li>• Invoice date format: DD-MM-YYYY (e.g., 25-12-2024)</li>
                <li>• disc_percentage: Must be between 0 and 100</li>
                <li>• gst_rate: Must be one of: 0, 0.1, 5, 12, 18, 28</li>
                <li>• taxable_value = (qty × unit_rate) - discount</li>
              </ul>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <label className="block text-sm font-semibold text-slate-800 mb-3">
                Upload Mode *
              </label>
              <div className="space-y-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="uploadMode"
                    value="insert"
                    checked={uploadMode === 'insert'}
                    onChange={(e) => setUploadMode(e.target.value as 'insert' | 'upsert')}
                    className="mt-1 w-4 h-4 text-blue-600 focus:ring-2 focus:ring-blue-500"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-800">Insert Only (Fast)</p>
                    <p className="text-xs text-slate-600">Only insert new invoices. Fails if invoice already exists. Recommended for bulk uploads.</p>
                  </div>
                </label>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="uploadMode"
                    value="upsert"
                    checked={uploadMode === 'upsert'}
                    onChange={(e) => setUploadMode(e.target.value as 'insert' | 'upsert')}
                    className="mt-1 w-4 h-4 text-blue-600 focus:ring-2 focus:ring-blue-500"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-800">Upsert (Slow)</p>
                    <p className="text-xs text-slate-600">Update existing invoices or insert new ones. Slower but handles duplicates.</p>
                  </div>
                </label>
              </div>
            </div>

            <button
              onClick={downloadTemplate}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition"
            >
              <Download className="w-5 h-5" />
              Download CSV Template
            </button>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Select CSV File *
              </label>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setBulkFile(e.target.files?.[0] || null)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {bulkFile && (
                <p className="text-sm text-slate-600 mt-2">
                  Selected: {bulkFile.name}
                </p>
              )}
            </div>

            <button
              onClick={handleBulkUpload}
              disabled={!bulkFile || uploading}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="w-5 h-5" />
              {uploading ? 'Uploading...' : `Upload Invoices (${uploadMode === 'insert' ? 'Insert' : 'Upsert'})`}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Upload Results</h2>

          {!uploadResult && !uploading && (
            <div className="text-center py-12 text-slate-400">
              <AlertCircle className="w-16 h-16 mx-auto mb-4" />
              <p>No upload performed yet</p>
              <p className="text-sm mt-1">Results will appear here after upload</p>
            </div>
          )}

          {uploading && (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-slate-600 font-medium">Processing invoices...</p>
              {uploadProgress && (
                <div className="mt-4">
                  <div className="bg-slate-200 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-blue-600 h-full transition-all duration-300"
                      style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-slate-600 mt-2">
                    {uploadProgress.current} of {uploadProgress.total} invoices processed
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Please do not close this page or refresh until complete
                  </p>
                </div>
              )}
            </div>
          )}

          {uploadResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-700 font-medium">Successful</p>
                  <p className="text-3xl font-bold text-green-600">{uploadResult.success}</p>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm text-red-700 font-medium">Failed</p>
                  <p className="text-3xl font-bold text-red-600">{uploadResult.failed}</p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <p className="text-sm text-slate-700 font-medium mb-1">Reference Number:</p>
                <p className="text-lg font-mono font-bold text-slate-900">{uploadResult.reference}</p>
                <p className="text-xs text-slate-500 mt-1">Use this reference to track or delete this upload batch</p>
              </div>

              {uploadResult.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-h-64 overflow-y-auto">
                  <p className="text-sm text-red-700 font-medium mb-2">Errors:</p>
                  <ul className="text-xs text-red-600 space-y-1">
                    {uploadResult.errors.map((error, index) => (
                      <li key={index}>• {error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
