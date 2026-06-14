import { useState, useEffect, useCallback } from 'react';
import { UserPlus, Phone, Edit, ToggleLeft, ToggleRight, Shield } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import useAdminStore from '../../store/adminStore';
import DataTable from '../../components/ui/DataTable';
import SearchBar from '../../components/ui/SearchBar';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Dropdown from '../../components/ui/Dropdown';

const createClientSchema = yup.object({
  name: yup.string().trim().max(100, 'Name cannot exceed 100 characters').required('Client name is required'),
  email: yup.string().trim().email('Please provide a valid email').required('Email is required'),
  password: yup.string().min(8, 'Password must be at least 8 characters').required('Password is required'),
  phone: yup.string().trim().max(15, 'Phone number cannot exceed 15 characters').optional(),
  address: yup.string().trim().max(500, 'Address cannot exceed 500 characters').optional(),
  roModel: yup.string().trim().optional(),
  amcPlan: yup.string().trim().optional(),
  amcExpiry: yup.string().trim().optional(),
});

const editClientSchema = yup.object({
  name: yup.string().trim().max(100, 'Name cannot exceed 100 characters').required('Client name is required'),
  email: yup.string().trim().email('Please provide a valid email').required('Email is required'),
  phone: yup.string().trim().max(15, 'Phone number cannot exceed 15 characters').optional(),
  address: yup.string().trim().max(500, 'Address cannot exceed 500 characters').optional(),
  roModel: yup.string().trim().optional(),
  amcPlan: yup.string().trim().optional(),
  amcExpiry: yup.string().trim().optional(),
});

const ClientManagement = () => {
  const {
    clients, clientPagination, clientsLoading,
    fetchClients, createClient, updateClient, toggleClientStatus,
    plans, fetchPlans,
  } = useAdminStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [amcFilter, setAmcFilter] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit: handleHookSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: (values, context, options) => {
      const schema = editingClient ? editClientSchema : createClientSchema;
      return yupResolver(schema)(values, context, options);
    },
    defaultValues: {
      name: '', email: '', password: '', phone: '', address: '', roModel: '', amcPlan: '', amcExpiry: '',
    },
  });

  const loadClients = useCallback(() => {
    fetchClients({ search, status: statusFilter, amcStatus: amcFilter, page, limit: 10 });
  }, [fetchClients, search, statusFilter, amcFilter, page]);

  useEffect(() => {
    loadClients();
    fetchPlans().catch(() => {});
  }, [loadClients, fetchPlans]);

  const handleSearch = (value) => { setSearch(value); setPage(1); };

  const handleFilterChange = (key, value) => {
    if (key === 'status') setStatusFilter(value);
    if (key === 'amcStatus') setAmcFilter(value);
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingClient(null);
    reset({ name: '', email: '', password: '', phone: '', address: '', roModel: '', amcPlan: '', amcExpiry: '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (client) => {
    setEditingClient(client);
    reset({
      name: client.name || '',
      email: client.email || '',
      password: '',
      phone: client.phone || '',
      address: client.address || '',
      roModel: client.roModel || '',
      amcPlan: client.amcPlan?._id || '',
      amcExpiry: client.amcExpiry ? new Date(client.amcExpiry).toISOString().split('T')[0] : '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    setFormError('');
    try {
      const payload = {
        ...data,
        amcPlan: data.amcPlan || null,
        amcExpiry: data.amcExpiry || null,
      };
      if (editingClient) {
        const updates = { ...payload };
        delete updates.password;
        await updateClient(editingClient._id, updates);
      } else {
        await createClient(payload);
      }
      setModalOpen(false);
      loadClients();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleToggleStatus = (client) => {
    setSelectedClient(client);
    setConfirmOpen(true);
  };

  const confirmToggle = async () => {
    try {
      await toggleClientStatus(selectedClient._id);
      setConfirmOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Client',
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
            {row.name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-slate-800">{row.name}</p>
            <p className="text-xs text-slate-400">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      label: 'Phone',
      render: (val) => (
        <span className="flex items-center gap-1 text-slate-600">
          <Phone size={14} className="text-slate-400" />
          {val || '—'}
        </span>
      ),
    },
    {
      key: 'roModel',
      label: 'RO Model',
      render: (val) => <span className="text-slate-600">{val || '—'}</span>,
    },
    {
      key: 'amcPlan',
      label: 'AMC Plan',
      render: (val) => val ? (
        <span className="flex items-center gap-1">
          <Shield size={14} className="text-sky-500" />
          <span className="text-sm font-medium text-sky-700">{val.name}</span>
        </span>
      ) : (
        <span className="text-slate-400 text-sm">No Plan</span>
      ),
    },
    {
      key: 'amcExpiry',
      label: 'AMC Expiry',
      render: (val) => {
        if (!val) return <span className="text-slate-400">—</span>;
        const isExpired = new Date(val) < new Date();
        return (
          <StatusBadge
            status={isExpired ? 'Expired' : 'Active'}
            size="xs"
          />
        );
      },
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (val) => <StatusBadge status={val ? 'Active' : 'Inactive'} size="xs" />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); openEditModal(row); }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-50 transition-colors"
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleToggleStatus(row); }}
            className={`p-1.5 rounded-lg transition-colors ${
              row.isActive
                ? 'text-slate-400 hover:text-rose-500 hover:bg-rose-50'
                : 'text-slate-400 hover:text-emerald-500 hover:bg-emerald-50'
            }`}
            title={row.isActive ? 'Deactivate' : 'Activate'}
          >
            {row.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6" id="client-management">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Clients</h2>
          <p className="text-sm text-slate-500 mt-1">Manage your customer accounts</p>
        </div>
        <button onClick={openCreateModal} className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 text-white rounded-xl font-medium hover:bg-sky-600 transition-colors shadow-sm" id="add-client-btn">
          <UserPlus size={18} />
          Add Client
        </button>
      </div>

      <SearchBar
        placeholder="Search clients by name, email, or phone..."
        value={search}
        onChange={handleSearch}
        filters={[
          {
            key: 'status', label: 'All Status', value: statusFilter,
            options: [
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ],
          },
          {
            key: 'amcStatus', label: 'AMC Status', value: amcFilter,
            options: [
              { value: 'active', label: 'AMC Active' },
              { value: 'expired', label: 'AMC Expired' },
            ],
          },
        ]}
        onFilterChange={handleFilterChange}
      />

      <DataTable columns={columns} data={clients} isLoading={clientsLoading} emptyMessage="No clients found" />

      {clientPagination && (
        <Pagination
          currentPage={clientPagination.page}
          totalPages={clientPagination.totalPages}
          totalItems={clientPagination.total}
          itemsPerPage={clientPagination.limit}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingClient ? 'Edit Client' : 'Add New Client'}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancel</button>
            <button onClick={handleHookSubmit(onSubmit)} disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-white bg-sky-500 rounded-xl hover:bg-sky-600 transition-colors disabled:opacity-50" id="save-client-btn">
              {isSubmitting ? 'Saving...' : editingClient ? 'Update' : 'Create'}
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
              <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
              <input
                type="text"
                className={`input-field ${errors.name ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                {...register('name')}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                className={`input-field ${errors.email ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                {...register('email')}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>
          </div>
          {!editingClient && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password *</label>
              <input
                type="password"
                className={`input-field ${errors.password ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                {...register('password')}
              />
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                className={`input-field ${errors.phone ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                {...register('phone')}
              />
              {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">RO Model</label>
              <input
                type="text"
                className={`input-field ${errors.roModel ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
                {...register('roModel')}
              />
              {errors.roModel && <p className="text-red-500 text-xs mt-1">{errors.roModel.message}</p>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <textarea
              className={`input-field ${errors.address ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
              rows={2}
              {...register('address')}
            />
            {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address.message}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">AMC Plan</label>
              <Dropdown
                placeholder="No Plan"
                options={plans.map((p) => ({
                  value: p._id,
                  label: `${p.name} (₹${p.price})`,
                }))}
                showClearOption={true}
                clearOptionLabel="No Plan"
                error={errors.amcPlan?.message}
                {...register('amcPlan', {
                  onChange: (e) => {
                    const planId = e.target.value;
                    if (planId) {
                      const selected = plans.find((p) => p._id === planId);
                      if (selected) {
                        const d = new Date();
                        d.setMonth(d.getMonth() + selected.durationMonths);
                        setValue('amcExpiry', d.toISOString().split('T')[0]);
                      }
                    } else {
                      setValue('amcExpiry', '');
                    }
                  }
                })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">AMC Expiry</label>
              <input
                type="date"
                className="input-field"
                {...register('amcExpiry')}
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirmToggle}
        title={selectedClient?.isActive ? 'Deactivate Client' : 'Activate Client'}
        message={`Are you sure you want to ${selectedClient?.isActive ? 'deactivate' : 'activate'} ${selectedClient?.name}?`}
        confirmText={selectedClient?.isActive ? 'Deactivate' : 'Activate'}
        variant={selectedClient?.isActive ? 'danger' : 'info'}
      />
    </div>
  );
};

export default ClientManagement;
