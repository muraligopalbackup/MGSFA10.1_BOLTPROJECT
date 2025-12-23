import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, Edit, Trash2, Save, X, Search } from 'lucide-react';

interface PriceList {
  id: string;
  pricelist_code: string;
  pricelist_name: string;
  description: string | null;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export default function PriceListManagement() {
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [filteredPriceLists, setFilteredPriceLists] = useState<PriceList[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    pricelist_code: '',
    pricelist_name: '',
    description: '',
    effective_from: new Date().toISOString().split('T')[0],
    effective_to: '',
    is_active: true,
    is_default: false,
  });

  useEffect(() => {
    fetchPriceLists();
  }, []);

  useEffect(() => {
    const filtered = priceLists.filter(pl =>
      pl.pricelist_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pl.pricelist_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (pl.description && pl.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    setFilteredPriceLists(filtered);
  }, [searchTerm, priceLists]);

  const fetchPriceLists = async () => {
    try {
      const { data, error } = await supabase
        .from('pricelist_master_tbl')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPriceLists(data || []);
    } catch (error) {
      console.error('Error fetching price lists:', error);
      alert('Error loading price lists');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editingId) {
        const { error } = await supabase
          .from('pricelist_master_tbl')
          .update({
            pricelist_code: formData.pricelist_code,
            pricelist_name: formData.pricelist_name,
            description: formData.description || null,
            effective_from: formData.effective_from,
            effective_to: formData.effective_to || null,
            is_active: formData.is_active,
            is_default: formData.is_default,
          })
          .eq('id', editingId);

        if (error) throw error;
        alert('Price list updated successfully');
      } else {
        const { error } = await supabase
          .from('pricelist_master_tbl')
          .insert([{
            pricelist_code: formData.pricelist_code,
            pricelist_name: formData.pricelist_name,
            description: formData.description || null,
            effective_from: formData.effective_from,
            effective_to: formData.effective_to || null,
            is_active: formData.is_active,
            is_default: formData.is_default,
          }]);

        if (error) throw error;
        alert('Price list created successfully');
      }

      setShowForm(false);
      setEditingId(null);
      resetForm();
      await fetchPriceLists();
    } catch (error: any) {
      console.error('Error saving price list:', error);
      alert(error.message || 'Error saving price list');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (priceList: PriceList) => {
    setFormData({
      pricelist_code: priceList.pricelist_code,
      pricelist_name: priceList.pricelist_name,
      description: priceList.description || '',
      effective_from: priceList.effective_from,
      effective_to: priceList.effective_to || '',
      is_active: priceList.is_active,
      is_default: priceList.is_default,
    });
    setEditingId(priceList.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this price list?')) return;

    try {
      const { error } = await supabase
        .from('pricelist_master_tbl')
        .delete()
        .eq('id', id);

      if (error) throw error;
      alert('Price list deleted successfully');
      await fetchPriceLists();
    } catch (error: any) {
      console.error('Error deleting price list:', error);
      alert(error.message || 'Error deleting price list');
    }
  };

  const resetForm = () => {
    setFormData({
      pricelist_code: '',
      pricelist_name: '',
      description: '',
      effective_from: new Date().toISOString().split('T')[0],
      effective_to: '',
      is_active: true,
      is_default: false,
    });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    resetForm();
  };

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
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Price List Management</h1>
        <p className="text-slate-600">Manage price lists and their validity periods</p>
      </div>

      {!showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search price lists..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="ml-4 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <Plus className="w-4 h-4" />
              Add Price List
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700 text-sm">Code</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700 text-sm">Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700 text-sm">Description</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700 text-sm">Effective From</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700 text-sm">Effective To</th>
                  <th className="text-center py-3 px-4 font-semibold text-slate-700 text-sm">Active</th>
                  <th className="text-center py-3 px-4 font-semibold text-slate-700 text-sm">Default</th>
                  <th className="text-center py-3 px-4 font-semibold text-slate-700 text-sm">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredPriceLists.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      {searchTerm ? 'No price lists found matching your search' : 'No price lists yet. Create your first one!'}
                    </td>
                  </tr>
                ) : (
                  filteredPriceLists.map((priceList) => (
                    <tr key={priceList.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 text-sm font-medium text-slate-800">
                        {priceList.pricelist_code}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-800">
                        {priceList.pricelist_name}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-600">
                        {priceList.description || '-'}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-600">
                        {new Date(priceList.effective_from).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-600">
                        {priceList.effective_to ? new Date(priceList.effective_to).toLocaleDateString() : 'No End Date'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          priceList.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {priceList.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {priceList.is_default && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            Default
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleEdit(priceList)}
                            className="p-1 hover:bg-blue-50 text-blue-600 rounded transition"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(priceList.id)}
                            className="p-1 hover:bg-red-50 text-red-600 rounded transition"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-xl font-semibold text-slate-800">
              {editingId ? 'Edit Price List' : 'Create New Price List'}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Price List Code *
                </label>
                <input
                  type="text"
                  required
                  value={formData.pricelist_code}
                  onChange={(e) => setFormData({ ...formData, pricelist_code: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., PL001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Price List Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.pricelist_name}
                  onChange={(e) => setFormData({ ...formData, pricelist_name: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Standard Price List"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Brief description of the price list"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Effective From *
                </label>
                <input
                  type="date"
                  required
                  value={formData.effective_from}
                  onChange={(e) => setFormData({ ...formData, effective_from: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Effective To
                </label>
                <input
                  type="date"
                  value={formData.effective_to}
                  onChange={(e) => setFormData({ ...formData, effective_to: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-slate-500">Leave empty for no end date</p>
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-slate-700">Active</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_default}
                    onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-slate-700">Set as Default</span>
                </label>
              </div>
            </div>

            <div className="flex gap-3 mt-6 pt-6 border-t border-slate-200">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : editingId ? 'Update Price List' : 'Create Price List'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
              >
                <X className="w-4 h-4 inline mr-2" />
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
