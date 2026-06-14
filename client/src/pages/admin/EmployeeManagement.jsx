import { useState, useEffect, useCallback } from 'react';
import { UserPlus, Mail, Phone, ToggleLeft, ToggleRight, Edit } from 'lucide-react';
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

const createSchema = yup.object({
  name: yup
    .string()
    .trim()
    .max(100, 'Name cannot exceed 100 characters')
    .required('Employee name is required'),
  email: yup
    .string()
    .trim()
    .email('Please provide a valid email')
    .required('Email is required'),
  password: yup
    .string()
    .min(8, 'Password must be at least 8 characters')
    .required('Password is required'),
  phone: yup
    .string()
    .trim()
    .max(15, 'Phone number cannot exceed 15 characters')
    .optional(),
  address: yup
    .string()
    .trim()
    .max(500, 'Address cannot exceed 500 characters')
    .optional(),
});

const editSchema = yup.object({
  name: yup
    .string()
    .trim()
    .max(100, 'Name cannot exceed 100 characters')
    .required('Employee name is required'),
  email: yup
    .string()
    .trim()
    .email('Please provide a valid email')
    .required('Email is required'),
  phone: yup
    .string()
    .trim()
    .max(15, 'Phone number cannot exceed 15 characters')
    .optional(),
  address: yup
    .string()
    .trim()
    .max(500, 'Address cannot exceed 500 characters')
    .optional(),
});

const EmployeeManagement = () => {
  const {
    employees, employeePagination, employeesLoading,
    fetchEmployees, createEmployee, updateEmployee, toggleEmployeeStatus,
  } = useAdminStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit: handleHookSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: (values, context, options) => {
      const currentSchema = editingEmployee ? editSchema : createSchema;
      return yupResolver(currentSchema)(values, context, options);
    },
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
      address: '',
    },
  });

  const loadEmployees = useCallback(() => {
    fetchEmployees({ search, status: statusFilter, page, limit: 10 });
  }, [fetchEmployees, search, statusFilter, page]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleFilterChange = (key, value) => {
    if (key === 'status') setStatusFilter(value);
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingEmployee(null);
    reset({ name: '', email: '', password: '', phone: '', address: '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (employee) => {
    setEditingEmployee(employee);
    reset({
      name: employee.name || '',
      email: employee.email || '',
      password: '',
      phone: employee.phone || '',
      address: employee.address || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    setFormError('');
    try {
      if (editingEmployee) {
        const updates = { ...data };
        delete updates.password;
        await updateEmployee(editingEmployee._id, updates);
      } else {
        await createEmployee(data);
      }
      setModalOpen(false);
      loadEmployees();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleToggleStatus = (employee) => {
    setSelectedEmployee(employee);
    setConfirmOpen(true);
  };

  const confirmToggle = async () => {
    try {
      await toggleEmployeeStatus(selectedEmployee._id);
      setConfirmOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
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
      key: 'isActive',
      label: 'Status',
      render: (val) => (
        <StatusBadge status={val ? 'Active' : 'Inactive'} />
      ),
    },
    {
      key: 'createdAt',
      label: 'Joined',
      render: (val) => (
        <span className="text-slate-500">
          {val ? new Date(val).toLocaleDateString() : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              openEditModal(row);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-50 transition-colors"
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleStatus(row);
            }}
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
    <div className="space-y-6" id="employee-management">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Employees</h2>
          <p className="text-sm text-slate-500 mt-1">
            Manage your service technicians
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 text-white rounded-xl font-medium hover:bg-sky-600 transition-colors shadow-sm"
          id="add-employee-btn"
        >
          <UserPlus size={18} />
          Add Employee
        </button>
      </div>

      {/* Search & Filters */}
      <SearchBar
        placeholder="Search employees by name, email, or phone..."
        value={search}
        onChange={handleSearch}
        filters={[
          {
            key: 'status',
            label: 'All Status',
            value: statusFilter,
            options: [
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ],
          },
        ]}
        onFilterChange={handleFilterChange}
      />

      {/* Table */}
      <DataTable
        columns={columns}
        data={employees}
        isLoading={employeesLoading}
        emptyMessage="No employees found"
      />

      {/* Pagination */}
      {employeePagination && (
        <Pagination
          currentPage={employeePagination.page}
          totalPages={employeePagination.totalPages}
          totalItems={employeePagination.total}
          itemsPerPage={employeePagination.limit}
          onPageChange={setPage}
        />
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEmployee ? 'Edit Employee' : 'Add New Employee'}
        footer={
          <>
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleHookSubmit(onSubmit)}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-sky-500 rounded-xl hover:bg-sky-600 transition-colors disabled:opacity-50"
              id="save-employee-btn"
            >
              {isSubmitting ? 'Saving...' : editingEmployee ? 'Update' : 'Create'}
            </button>
          </>
        }
      >
        <form onSubmit={handleHookSubmit(onSubmit)} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
              {formError}
            </div>
          )}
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
          {!editingEmployee && (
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
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <textarea
              className={`input-field ${errors.address ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
              rows={2}
              {...register('address')}
            />
            {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address.message}</p>}
          </div>
        </form>
      </Modal>

      {/* Confirm Toggle Dialog */}
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirmToggle}
        title={selectedEmployee?.isActive ? 'Deactivate Employee' : 'Activate Employee'}
        message={`Are you sure you want to ${
          selectedEmployee?.isActive ? 'deactivate' : 'activate'
        } ${selectedEmployee?.name}?`}
        confirmText={selectedEmployee?.isActive ? 'Deactivate' : 'Activate'}
        variant={selectedEmployee?.isActive ? 'danger' : 'info'}
      />
    </div>
  );
};

export default EmployeeManagement;
