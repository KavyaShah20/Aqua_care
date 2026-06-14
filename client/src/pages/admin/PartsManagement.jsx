import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit, Trash2, Package } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import useAdminStore from '../../store/adminStore';
import DataTable from '../../components/ui/DataTable';
import SearchBar from '../../components/ui/SearchBar';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Dropdown from '../../components/ui/Dropdown';

const categories = [
  { value: 'filter', label: 'Filter' },
  { value: 'membrane', label: 'Membrane' },
  { value: 'pump', label: 'Pump' },
  { value: 'valve', label: 'Valve' },
  { value: 'tubing', label: 'Tubing' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'other', label: 'Other' },
];

const partSchema = yup.object({
  name: yup.string().trim().max(200, 'Part name cannot exceed 200 characters').required('Part name is required'),
  partNumber: yup.string().trim().required('Part number is required'),
  unitCost: yup
    .number()
    .typeError('Unit cost must be a number')
    .min(0, 'Unit cost cannot be negative')
    .required('Unit cost is required'),
  category: yup
    .string()
    .oneOf(['filter', 'membrane', 'pump', 'valve', 'tubing', 'electrical', 'other'], 'Invalid category')
    .default('other'),
  description: yup.string().trim().max(500, 'Description cannot exceed 500 characters').optional(),
});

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
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit: handleHookSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(partSchema),
    defaultValues: {
      name: '', partNumber: '', unitCost: '', category: 'other', description: '',
    },
  });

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
    reset({ name: '', partNumber: '', unitCost: '', category: 'other', description: '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (part) => {
    setEditingPart(part);
    reset({
      name: part.name,
      partNumber: part.partNumber,
      unitCost: part.unitCost,
      category: part.category,
      description: part.description || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    setFormError('');
    try {
      const payload = { ...data, unitCost: Number(data.unitCost) };
      if (editingPart) {
        await updatePart(editingPart._id, payload);
      } else {
        await createPart(payload);
      }
      setModalOpen(false);
      loadParts();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Operation failed');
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
            <button onClick={handleHookSubmit(onSubmit)} disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-white bg-sky-500 rounded-xl hover:bg-sky-600 transition-colors disabled:opacity-50">
              {isSubmitting ? 'Saving...' : editingPart ? 'Update' : 'Create'}
            </button>
          </>
        }
      >
        <form onSubmit={handleHookSubmit(onSubmit)} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{formError}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Part Name *</label>
              <input
                type="text"
                className={`input-field ${errors.name ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                {...register('name')}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Part Number *</label>
              <input
                type="text"
                className={`input-field ${errors.partNumber ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                {...register('partNumber')}
              />
              {errors.partNumber && <p className="text-red-500 text-xs mt-1">{errors.partNumber.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Unit Cost (₹) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className={`input-field ${errors.unitCost ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                {...register('unitCost')}
              />
              {errors.unitCost && <p className="text-red-500 text-xs mt-1">{errors.unitCost.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <Dropdown
                placeholder="Select category..."
                error={errors.category?.message}
                options={categories}
                {...register('category')}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea
              className={`input-field ${errors.description ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
              rows={2}
              {...register('description')}
            />
            {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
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
