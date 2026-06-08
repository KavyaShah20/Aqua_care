import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit, Trash2, Package } from 'lucide-react';
import useAdminStore from '../../store/adminStore';
import DataTable from '../../components/ui/DataTable';
import SearchBar from '../../components/ui/SearchBar';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

const categories = [
  { value: 'filter', label: 'Filter' },
  { value: 'membrane', label: 'Membrane' },
  { value: 'pump', label: 'Pump' },
  { value: 'valve', label: 'Valve' },
  { value: 'tubing', label: 'Tubing' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'other', label: 'Other' },
];

const PartsManagement = () => {
  const {
    parts, partPagination, partsLoading,
    fetchParts, createPart, updatePart, deletePart,
  } = useAdminStore();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedPart, setSelectedPart] = useState(null);
  const [formData, setFormData] = useState({
    name: '', partNumber: '', unitCost: '', category: 'other', description: '',
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadParts = useCallback(() => {
    fetchParts({ search, category: categoryFilter, page, limit: 20 });
  }, [fetchParts, search, categoryFilter, page]);

  useEffect(() => { loadParts(); }, [loadParts]);

  const handleSearch = (value) => { setSearch(value); setPage(1); };
  const handleFilterChange = (key, value) => {
    if (key === 'category') setCategoryFilter(value);
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingPart(null);
    setFormData({ name: '', partNumber: '', unitCost: '', category: 'other', description: '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (part) => {
    setEditingPart(part);
    setFormData({
      name: part.name, partNumber: part.partNumber,
      unitCost: part.unitCost, category: part.category,
      description: part.description || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError('');
    try {
      const payload = { ...formData, unitCost: Number(formData.unitCost) };
      if (editingPart) {
        await updatePart(editingPart._id, payload);
      } else {
        await createPart(payload);
      }
      setModalOpen(false);
      loadParts();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (part) => {
    setSelectedPart(part);
    setConfirmOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await deletePart(selectedPart._id);
      setConfirmOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Part Name',
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
            <Package size={18} />
          </div>
          <div>
            <p className="font-medium text-slate-800">{val}</p>
            <p className="text-xs text-slate-400">{row.partNumber}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (val) => (
        <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded-full capitalize">
          {val}
        </span>
      ),
    },
    {
      key: 'unitCost',
      label: 'Unit Cost',
      render: (val) => (
        <span className="font-medium text-slate-700">₹{(val || 0).toLocaleString()}</span>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (val) => (
        <span className="text-slate-500 text-sm max-w-[200px] truncate block">{val || '—'}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <button onClick={(e) => { e.stopPropagation(); openEditModal(row); }} className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-50 transition-colors" title="Edit">
            <Edit size={16} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); handleDelete(row); }} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors" title="Delete">
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6" id="parts-management">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Parts Inventory</h2>
          <p className="text-sm text-slate-500 mt-1">Manage RO water purifier spare parts</p>
        </div>
        <button onClick={openCreateModal} className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 text-white rounded-xl font-medium hover:bg-sky-600 transition-colors shadow-sm" id="add-part-btn">
          <Plus size={18} />
          Add Part
        </button>
      </div>

      <SearchBar
        placeholder="Search parts by name or part number..."
        value={search}
        onChange={handleSearch}
        filters={[
          {
            key: 'category', label: 'All Categories', value: categoryFilter,
            options: categories,
          },
        ]}
        onFilterChange={handleFilterChange}
      />

      <DataTable columns={columns} data={parts} isLoading={partsLoading} emptyMessage="No parts found" />

      {partPagination && (
        <Pagination
          currentPage={partPagination.page}
          totalPages={partPagination.totalPages}
          totalItems={partPagination.total}
          itemsPerPage={partPagination.limit}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPart ? 'Edit Part' : 'Add New Part'}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancel</button>
            <button onClick={handleSubmit} disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-white bg-sky-500 rounded-xl hover:bg-sky-600 transition-colors disabled:opacity-50">
              {isSubmitting ? 'Saving...' : editingPart ? 'Update' : 'Create'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{formError}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Part Name *</label>
              <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Part Number *</label>
              <input type="text" value={formData.partNumber} onChange={(e) => setFormData({ ...formData, partNumber: e.target.value.toUpperCase() })} className="input-field" required />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Unit Cost (₹) *</label>
              <input type="number" value={formData.unitCost} onChange={(e) => setFormData({ ...formData, unitCost: e.target.value })} className="input-field" required min="0" step="0.01" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="input-field">
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="input-field" rows={2} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirmDelete}
        title="Delete Part"
        message={`Are you sure you want to delete "${selectedPart?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
};

export default PartsManagement;
