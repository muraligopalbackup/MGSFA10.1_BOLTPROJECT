import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getGPSLocation, updateUserLocation, updateUserActivity } from '../../utils/gps';
import {
  Save, Camera, Upload, X, User, Calendar, CreditCard,
  Truck, MapPin, FileText, CheckCircle, Image as ImageIcon
} from 'lucide-react';
import ShareExport from '../shared/ShareExport';

interface Customer {
  id: string;
  customer_code: string;
  customer_name: string;
  mobile_no: string;
}

interface Branch {
  id: string;
  branch_code: string;
  branch_name: string;
}

export default function QuickOrder() {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [orderType, setOrderType] = useState('regular');
  const [paymentType, setPaymentType] = useState('credit');
  const [modeOfTransport, setModeOfTransport] = useState('company_vehicle');
  const [notes, setNotes] = useState('');

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [savedOrderId, setSavedOrderId] = useState<string | null>(null);
  const [printData, setPrintData] = useState<any>(null);

  useEffect(() => {
    loadCustomers();
    loadBranches();
  }, []);

  useEffect(() => {
    if (customerSearch.length >= 2) {
      const filtered = customers.filter(c =>
        c.customer_code.toLowerCase().includes(customerSearch.toLowerCase()) ||
        c.customer_name.toLowerCase().includes(customerSearch.toLowerCase()) ||
        c.mobile_no.includes(customerSearch)
      );
      setFilteredCustomers(filtered.slice(0, 10));
    } else {
      setFilteredCustomers([]);
    }
  }, [customerSearch, customers]);

  const loadCustomers = async () => {
    const { data } = await supabase
      .from('customer_master_tbl')
      .select('id, customer_code, customer_name, mobile_no')
      .eq('is_active', true)
      .order('customer_name')
      .limit(100000);

    if (data) setCustomers(data);
  };

  const loadBranches = async () => {
    const { data } = await supabase
      .from('branch_master_tbl')
      .select('id, branch_code, branch_name')
      .eq('is_active', true)
      .order('branch_name');

    if (data) setBranches(data);
  };

  const selectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setCustomerSearch(`${customer.customer_code} - ${customer.customer_name}`);
    setFilteredCustomers([]);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (imageFiles.length + files.length > 5) {
      setMessage('Maximum 5 images allowed');
      setMessageType('error');
      return;
    }

    const validFiles: File[] = [];
    let processedCount = 0;

    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setMessage('Each image must be less than 5MB');
        setMessageType('error');
        continue;
      }

      if (!file.type.startsWith('image/')) {
        setMessage('Please select valid image files only');
        setMessageType('error');
        continue;
      }

      validFiles.push(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => [...prev, reader.result as string]);
        processedCount++;
        if (processedCount === validFiles.length) {
          setMessage('');
        }
      };
      reader.readAsDataURL(file);
    }

    if (validFiles.length > 0) {
      setImageFiles(prev => [...prev, ...validFiles]);
    }
  };

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!selectedCustomer) {
      setMessage('Please select a customer');
      setMessageType('error');
      return;
    }

    if (imageFiles.length === 0) {
      setMessage('Please upload at least one image of the order items');
      setMessageType('error');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const gpsLocation = await getGPSLocation();
      if (gpsLocation && user?.id) {
        await updateUserLocation(user.id, gpsLocation.latitude, gpsLocation.longitude);
      } else if (user?.id) {
        await updateUserActivity(user.id);
      }

      const { data: orderNoData, error: orderNoError } = await supabase.rpc('generate_document_number', { doc_type: 'QO' });

      if (orderNoError) {
        throw new Error('Failed to generate order number: ' + orderNoError.message);
      }

      const orderNo = orderNoData;

      const base64Images: string[] = [];
      for (const file of imageFiles) {
        const reader = new FileReader();
        const promise = new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        const base64 = await promise;
        base64Images.push(base64);
      }

      const { data: routeMapping } = await supabase
        .from('route_customer_mapping_tbl')
        .select('route_id')
        .eq('customer_id', selectedCustomer.id)
        .eq('is_active', true)
        .maybeSingle();

      const quickOrderData: any = {
        order_no: orderNo,
        order_date: orderDate,
        customer_id: selectedCustomer.id,
        branch_id: selectedBranch || null,
        route_id: routeMapping?.route_id || null,
        field_staff_id: user?.id,
        order_type: orderType,
        payment_terms: paymentType,
        mode_of_transport: modeOfTransport,
        notes: notes || null,
        order_status: 'pending',
        gps_latitude: gpsLocation?.latitude || null,
        gps_longitude: gpsLocation?.longitude || null,
        created_by: user?.id
      };

      base64Images.forEach((img, index) => {
        quickOrderData[`order_image_url_${index + 1}`] = img;
      });

      const { data: insertedOrder, error } = await supabase
        .from('quick_order_tbl')
        .insert([quickOrderData])
        .select()
        .single();

      if (error) throw error;

      setMessage('Quick order created successfully!');
      setMessageType('success');
      setSavedOrderId(insertedOrder.id);

      const printInfo = {
        orderId: insertedOrder.id,
        orderNo: orderNo,
        orderDate: orderDate,
        customerId: selectedCustomer.id,
        branchId: selectedBranch || null,
        imageUrls: base64Images
      };
      setPrintData(printInfo);

      setShowPrintDialog(true);
    } catch (error) {
      console.error('Error:', error);
      setMessage('Error creating quick order. Please try again.');
      setMessageType('error');
      setSaving(false);
    }
  };

  const handlePrintOrder = async () => {
    if (!printData || !savedOrderId) return;

    const {  data: companyData } = await supabase
      .from('company_master_tbl')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    let branchData = null;
    if (printData.branchId) {
      const { data } = await supabase
        .from('branch_master_tbl')
        .select('*')
        .eq('id', printData.branchId)
        .eq('is_active', true)
        .maybeSingle();
      branchData = data;
    }

    const { data: customerData } = await supabase
      .from('customer_master_tbl')
      .select('*')
      .eq('id', printData.customerId)
      .maybeSingle();

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const companyInfo = branchData || companyData;
    const companyName = branchData ? branchData.branch_name : companyData?.company_name;

    const imageUrls = printData.imageUrls || [];
    const firstPageHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Quick Order - ${printData.orderNo}</title>
        <style>
          @page { size: A4; margin: 10mm; }
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; padding: 15px; max-width: 210mm; margin: 0 auto; }
          .top-section { display: flex; gap: 10px; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 10px; min-height: 70mm; }
          .company-col { width: 25%; border-right: 1px solid #ccc; padding-right: 10px; }
          .company-col h3 { font-size: 12px; margin-bottom: 8px; font-weight: bold; }
          .company-col p { font-size: 10px; margin: 3px 0; line-height: 1.3; }
          .details-col { width: 75%; padding-left: 10px; }
          .title { text-align: center; margin-bottom: 10px; }
          .title h1 { font-size: 20px; margin-bottom: 5px; }
          .title .meta { font-size: 10px; }
          .title .meta span { margin: 0 5px; }
          .customer-info { font-size: 10px; }
          .customer-info > div { margin: 3px 0; }
          .customer-info span.label { color: #666; }
          .customer-info span.value { font-weight: 600; }
          .order-content { min-height: 210mm; }
          .order-content h3 { font-size: 13px; margin-bottom: 10px; font-weight: bold; }
          .img-container { text-align: center; max-height: 200mm; overflow: hidden; border: 1px solid #ccc; padding: 10px; }
          .img-container img { max-width: 100%; max-height: 195mm; object-fit: contain; }
          .footer { margin-top: 15px; padding-top: 10px; border-top: 2px solid #ccc; text-align: center; font-size: 10px; color: #666; }
          .no-print { margin-top: 20px; text-align: center; }
          .no-print button { padding: 10px 20px; font-size: 14px; cursor: pointer; margin: 0 5px; }
          @media print {
            body { padding: 0; }
            .no-print { display: none !important; }
            .page-break { page-break-before: always; }
          }
        </style>
      </head>
      <body>
        <div class="top-section">
          <div class="company-col">
            <h3>${branchData ? 'BRANCH' : 'COMPANY'}</h3>
            <p style="font-weight: bold; font-size: 11px;">${companyName || ''}</p>
            <p>${companyInfo?.address_line1 || ''}</p>
            ${companyInfo?.address_line2 ? `<p>${companyInfo.address_line2}</p>` : ''}
            <p>${companyInfo?.city || ''}, ${companyInfo?.state || ''}</p>
            <p style="margin-top: 5px; font-weight: 600;">Ph: ${companyInfo?.phone_no || ''}</p>
            ${companyInfo?.gst_no ? `<p style="margin-top: 3px;">GST: ${companyInfo.gst_no}</p>` : ''}
          </div>
          <div class="details-col">
            <div class="title">
              <h1>QUICK ORDER</h1>
              <div class="meta">
                <span><strong>Order No:</strong> ${printData.orderNo}</span>
                <span>|</span>
                <span><strong>Date:</strong> ${new Date(printData.orderDate).toLocaleDateString()}</span>
                <span>|</span>
                <span><strong>By:</strong> ${user?.full_name || ''}</span>
              </div>
            </div>
            <div class="customer-info">
              <div><span class="label">Customer:</span> <span class="value">${customerData?.customer_name || ''}</span></div>
              <div><span class="label">Code:</span> <span class="value">${customerData?.customer_code || ''}</span></div>
              <div><span class="label">Address:</span> <span class="value">${customerData?.address_line1 || ''}${customerData?.address_line2 ? ', ' + customerData.address_line2 : ''}, ${customerData?.city || ''}, ${customerData?.state || ''}</span></div>
              <div><span class="label">Phone:</span> <span class="value">${customerData?.mobile_no || ''}</span></div>
              <div><span class="label">Payment:</span> <span class="value">${paymentType}</span></div>
            </div>
          </div>
        </div>

        <div class="order-content">
          <h3>ORDER ITEMS ${imageUrls.length > 1 ? `(IMAGE 1 of ${imageUrls.length})` : '(IMAGE)'}</h3>
          <div class="img-container">
            <img src="${imageUrls[0] || ''}" alt="Order Items" />
          </div>
        </div>

        <div class="footer">
          <p>Thank you for your business!</p>
        </div>
    `;

    const additionalPagesHTML = imageUrls.slice(1).map((imgUrl: string, idx: number) => `
        <div class="page-break">
          <div class="top-section">
            <div class="company-col">
              <h3>${branchData ? 'BRANCH' : 'COMPANY'}</h3>
              <p style="font-weight: bold; font-size: 11px;">${companyName || ''}</p>
              <p>${companyInfo?.address_line1 || ''}</p>
              ${companyInfo?.address_line2 ? `<p>${companyInfo.address_line2}</p>` : ''}
              <p>${companyInfo?.city || ''}, ${companyInfo?.state || ''}</p>
              <p style="margin-top: 5px; font-weight: 600;">Ph: ${companyInfo?.phone_no || ''}</p>
              ${companyInfo?.gst_no ? `<p style="margin-top: 3px;">GST: ${companyInfo.gst_no}</p>` : ''}
            </div>
            <div class="details-col">
              <div class="title">
                <h1>QUICK ORDER</h1>
                <div class="meta">
                  <span><strong>Order No:</strong> ${printData.orderNo}</span>
                  <span>|</span>
                  <span><strong>Date:</strong> ${new Date(printData.orderDate).toLocaleDateString()}</span>
                </div>
              </div>
              <div class="customer-info">
                <div><span class="label">Customer:</span> <span class="value">${customerData?.customer_name || ''}</span></div>
                <div><span class="label">Code:</span> <span class="value">${customerData?.customer_code || ''}</span></div>
              </div>
            </div>
          </div>

          <div class="order-content">
            <h3>ORDER ITEMS (IMAGE ${idx + 2} of ${imageUrls.length})</h3>
            <div class="img-container">
              <img src="${imgUrl}" alt="Order Items ${idx + 2}" />
            </div>
          </div>

          <div class="footer">
            <p>Thank you for your business!</p>
          </div>
        </div>
    `).join('');

    printWindow.document.write(`
      ${firstPageHTML}
      ${additionalPagesHTML}
        <div class="no-print">
          <button onclick="window.print()">Print</button>
          <button onclick="window.close()">Close</button>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 500);
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  };

  const handleClosePrintDialog = () => {
    setShowPrintDialog(false);
    setSavedOrderId(null);
    setPrintData(null);
    setSelectedCustomer(null);
    setCustomerSearch('');
    setSelectedBranch('');
    setOrderDate(new Date().toISOString().split('T')[0]);
    setOrderType('regular');
    setPaymentType('credit');
    setModeOfTransport('company_vehicle');
    setNotes('');
    setImageFiles([]);
    setImagePreviews([]);
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Quick Order</h1>
        <p className="text-slate-600">Create orders quickly by capturing order details and uploading an image of items</p>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-lg border ${
          messageType === 'success'
            ? 'bg-green-50 border-green-200 text-green-800'
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <div className="flex items-center gap-2">
            {messageType === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <X className="w-5 h-5" />
            )}
            <p className="font-medium">{message}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            Order Details
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <User className="w-4 h-4 inline mr-1" />
                Customer *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search by customer code, name, or mobile..."
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
                {filteredCustomers.length > 0 && (
                  <div className="absolute z-50 w-full mt-2 bg-white border border-slate-300 rounded-lg shadow-2xl max-h-96 overflow-y-auto">
                    {filteredCustomers.map(customer => (
                      <button
                        key={customer.id}
                        onClick={() => selectCustomer(customer)}
                        className="w-full px-4 py-3 text-left hover:bg-blue-50 transition border-b border-slate-100 last:border-0"
                      >
                        <div className="font-semibold text-slate-800">
                          {customer.customer_code} - {customer.customer_name}
                        </div>
                        <div className="text-sm text-slate-600 mt-1">
                          Mobile: {customer.mobile_no}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {selectedCustomer && (
                <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-blue-900">
                        {selectedCustomer.customer_code} - {selectedCustomer.customer_name}
                      </div>
                      <div className="text-sm text-blue-700 mt-1">
                        Mobile: {selectedCustomer.mobile_no}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedCustomer(null);
                        setCustomerSearch('');
                      }}
                      className="p-1 hover:bg-blue-100 rounded transition"
                    >
                      <X className="w-4 h-4 text-blue-700" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <MapPin className="w-4 h-4 inline mr-1" />
                Branch
              </label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              >
                <option value="">Select Branch (Optional)</option>
                {branches.map(branch => (
                  <option key={branch.id} value={branch.id}>
                    {branch.branch_code} - {branch.branch_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                Order Date *
              </label>
              <input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Order Type
                </label>
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="regular">Regular</option>
                  <option value="urgent">Urgent</option>
                  <option value="sample">Sample</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <CreditCard className="w-4 h-4 inline mr-1" />
                  Payment
                </label>
                <select
                  value={paymentType}
                  onChange={(e) => setPaymentType(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="cash">Cash</option>
                  <option value="credit">Credit</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <Truck className="w-4 h-4 inline mr-1" />
                Transport Mode
              </label>
              <select
                value={modeOfTransport}
                onChange={(e) => setModeOfTransport(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              >
                <option value="company_vehicle">Company Vehicle</option>
                <option value="courier">Courier</option>
                <option value="customer_pickup">Customer Pickup</option>
                <option value="third_party">Third Party</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Additional notes or instructions..."
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-600" />
            Order Image *
          </h2>

          {imagePreviews.length === 0 ? (
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-blue-400 transition">
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 bg-blue-50 rounded-full">
                  <ImageIcon className="w-12 h-12 text-blue-600" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-slate-800 mb-2">
                    Upload Order Images (Max 5)
                  </p>
                  <p className="text-sm text-slate-600 mb-4">
                    Take photos or upload images showing the items required
                  </p>
                  <label className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Select Images
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      multiple
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-xs text-slate-500">
                  Supported formats: JPG, PNG, HEIC • Max size: 5MB each
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {imagePreviews.map((preview, index) => (
                  <div key={index} className="relative rounded-lg overflow-hidden border border-slate-200">
                    <div className="absolute top-2 left-2 bg-blue-600 text-white px-2 py-1 rounded text-xs font-semibold">
                      Image {index + 1}
                    </div>
                    <img
                      src={preview}
                      alt={`Order preview ${index + 1}`}
                      className="w-full h-auto"
                    />
                    <button
                      onClick={() => removeImage(index)}
                      className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 text-green-800">
                  <CheckCircle className="w-5 h-5" />
                  <p className="font-medium">{imagePreviews.length} image{imagePreviews.length > 1 ? 's' : ''} uploaded successfully</p>
                </div>
              </div>

              {imagePreviews.length < 5 && (
                <label className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition cursor-pointer">
                  <Camera className="w-4 h-4" />
                  Add More Images ({imagePreviews.length}/5)
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    multiple
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
              <Camera className="w-4 h-4" />
              Tips for Best Results
            </h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Ensure good lighting for clear image</li>
              <li>• Capture all items in the frame</li>
              <li>• Keep the camera steady</li>
              <li>• Include product codes if visible</li>
              <li>• Make sure handwriting is legible</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-6 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <button
          onClick={handleSubmit}
          disabled={saving || !selectedCustomer || imageFiles.length === 0}
          className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg shadow-lg"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Creating Quick Order...' : 'Create Quick Order'}
        </button>
      </div>

      {showPrintDialog && savedOrderId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Order Created Successfully!</h3>
              <p className="text-slate-600">Print or share your order</p>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex justify-center">
                <ShareExport
                  onPrint={async () => {
                    await handlePrintOrder();
                  }}
                  shareTitle={printData ? `Order ${printData.orderNo}` : 'Quick Order'}
                  shareText={`Quick Order created for ${selectedCustomer?.customer_name || 'customer'}`}
                />
              </div>

              <button
                onClick={handleClosePrintDialog}
                className="w-full px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
