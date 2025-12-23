import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Search, AlertCircle, Download, Trash2, RefreshCw } from 'lucide-react';

interface UploadError {
  id: string;
  reference_no: string;
  screen_name: string;
  row_number: number;
  error_message: string;
  row_data: any;
  created_at: string;
}

export default function UploadErrorLog() {
  useAuth();
  const [errors, setErrors] = useState<UploadError[]>([]);
  const [filteredErrors, setFilteredErrors] = useState<UploadError[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [screenFilter, setScreenFilter] = useState('');

  useEffect(() => {
    fetchErrors();
  }, []);

  useEffect(() => {
    filterErrors();
  }, [errors, searchTerm, screenFilter]);

  const fetchErrors = async () => {
    try {
      const { data, error } = await supabase
        .from('upload_error_tbl')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) {
        console.error('Supabase error fetching upload errors:', error);
        alert(`Error loading upload errors: ${error.message}`);
        throw error;
      }

      console.log('Fetched upload errors:', data);
      setErrors(data || []);
    } catch (error: any) {
      console.error('Error fetching upload errors:', error);
      alert(`Failed to load upload errors: ${error?.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const filterErrors = () => {
    let filtered = errors;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.reference_no.toLowerCase().includes(search) ||
          e.error_message.toLowerCase().includes(search) ||
          JSON.stringify(e.row_data).toLowerCase().includes(search)
      );
    }

    if (screenFilter) {
      filtered = filtered.filter((e) => e.screen_name === screenFilter);
    }

    setFilteredErrors(filtered);
  };

  const downloadErrors = () => {
    const headers = ['Reference', 'Screen', 'Row Number', 'Error Message', 'Row Data', 'Created At'];
    const rows = filteredErrors.map(e => [
      e.reference_no,
      e.screen_name,
      e.row_number,
      e.error_message,
      JSON.stringify(e.row_data),
      new Date(e.created_at).toLocaleString()
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `upload_errors_${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const deleteErrorsByReference = async (referenceNo: string) => {
    if (!confirm(`Delete all errors for reference ${referenceNo}?`)) return;

    try {
      const { error } = await supabase
        .from('upload_error_tbl')
        .delete()
        .eq('reference_no', referenceNo);

      if (error) throw error;
      await fetchErrors();
    } catch (error) {
      console.error('Error deleting errors:', error);
      alert('Error deleting errors. Please try again.');
    }
  };

  const uniqueScreens = Array.from(new Set(errors.map(e => e.screen_name)));
  const uniqueReferences = Array.from(new Set(filteredErrors.map(e => e.reference_no)));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Upload Error Log</h1>
        <p className="text-slate-600">View and manage upload errors from various screens</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-4 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search errors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={screenFilter}
              onChange={(e) => setScreenFilter(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Screens</option>
              {uniqueScreens.map(screen => (
                <option key={screen} value={screen}>{screen}</option>
              ))}
            </select>
            <button
              onClick={fetchErrors}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={downloadErrors}
              disabled={filteredErrors.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Download</span>
            </button>
          </div>
        </div>

        <div className="p-4">
          <div className="flex justify-between items-center mb-4">
            <div className="text-sm text-slate-600">
              Showing {filteredErrors.length} of {errors.length} errors
            </div>
            <div className="text-xs text-slate-500">
              {loading ? 'Loading...' : `Last updated: ${new Date().toLocaleTimeString()}`}
            </div>
          </div>

          {uniqueReferences.length > 0 && (
            <div className="space-y-6">
              {uniqueReferences.map(referenceNo => {
                const refErrors = filteredErrors.filter(e => e.reference_no === referenceNo);
                const firstError = refErrors[0];

                return (
                  <div key={referenceNo} className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="bg-slate-50 px-4 py-3 flex items-center justify-between border-b border-slate-200">
                      <div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="w-5 h-5 text-red-600" />
                          <span className="font-semibold text-slate-800">{referenceNo}</span>
                          <span className="text-sm text-slate-600">({refErrors.length} errors)</span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {firstError.screen_name} - {new Date(firstError.created_at).toLocaleString()}
                        </div>
                      </div>
                      <button
                        onClick={() => deleteErrorsByReference(referenceNo)}
                        className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition"
                        title="Delete all errors for this reference"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="text-left py-2 px-4 text-xs font-semibold text-slate-700">Row</th>
                            <th className="text-left py-2 px-4 text-xs font-semibold text-slate-700">Error Message</th>
                            <th className="text-left py-2 px-4 text-xs font-semibold text-slate-700">Data</th>
                          </tr>
                        </thead>
                        <tbody>
                          {refErrors.map((error) => (
                            <tr key={error.id} className="border-t border-slate-100">
                              <td className="py-2 px-4 text-sm text-slate-700">{error.row_number}</td>
                              <td className="py-2 px-4 text-sm text-red-700">{error.error_message}</td>
                              <td className="py-2 px-4 text-xs font-mono text-slate-600">
                                {JSON.stringify(error.row_data)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {filteredErrors.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <AlertCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-lg font-medium">No errors found</p>
              <p className="text-sm mt-1">Upload errors will appear here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
