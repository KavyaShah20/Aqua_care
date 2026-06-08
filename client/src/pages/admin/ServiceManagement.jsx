import { useState, useEffect, useCallback } from 'react';
import { Plus, Calendar, Filter } from 'lucide-react';
import useAdminStore from '../../store/adminStore';
import DataTable from '../../components/ui/DataTable';
import SearchBar from '../../components/ui/SearchBar';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';

const ServiceManagement = () => {
  const {
    services, servicePagination, servicesLoading,
    fetchServices, assignService,
    employees, fetchEmployees,
    clients, fetchClients,
  } = useAdminStore();

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    clientId: '', employeeId: '', scheduledDate: '', issueDescription: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadServices = useCallback(() => {
    fetchServices({ status: statusFilter, page, limit: 10 });
  }, [fetchServices, statusFilter, page]);

  useEffect(() => { loadServices(); }, [loadServices]);

  const handleFilterChange = (key, value) => {
    if (key === 'status') setStatusFilter(value);
    setPage(1);
  };

  const openAssignModal = async () => {
    setFormData({ clientId: '', employeeId: '', scheduledDate: '', issueDescription: '' });
    setFormError('');
    try {
      await Promise.all([
        fetchEmployees({ status: 'active', limit: 100 }),
        fetchClients({ status: 'active', limit: 100 }),
      ]);
    } catch {}
    setAssignModalOpen(true);
  };

  const handleAssign = async () => {
    if (!formData.clientId || !formData.employeeId || !formData.scheduledDate) {
      setFormError('Client, employee, and scheduled date are required');
      return;
    }
    setIsSubmitting(true);
    setFormError('');
    try {
      await assignService(formData);
      setAssignModalOpen(false);
      loadServices();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Assignment failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'client',
      label: 'Client',
      render: (val) => (
        <div>
          <p className="font-medium text-slate-800">{val?.name || 'N/A'}</p>
          <p className="text-xs text-slate-400">{val?.phone || val?.email}</p>
        </div>
      ),
    },
    {
      key: 'employee',
      label: 'Employee',
      render: (val) => val ? (
        <span className="text-slate-600">{val.name}</span>
      ) : (
        <span className="text-slate-400">Unassigned</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'scheduledDate',
      label: 'Scheduled',
      render: (val) => (
        <span className="text-slate-500 text-sm flex items-center gap-1">
          <Calendar size={13} className="text-slate-400" />
          {val ? new Date(val).toLocaleDateString() : '—'}
        </span>
      ),
    },
    {
      key: 'totalCost',
      label: 'Cost',
      render: (val) => (
        <span className="font-medium text-slate-700">₹{(val || 0).toLocaleString()}</span>
      ),
    },
    {
      key: 'paymentStatus',
      label: 'Payment',
      render: (val) => val ? <StatusBadge status={val} size="xs" /> : <span className="text-slate-400">—</span>,
    },
  ];

  return (
    <div className="space-y-6" id="service-management">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Services</h2>
          <p className="text-sm text-slate-500 mt-1">Track and manage service visits</p>
        </div>
        <button onClick={openAssignModal} className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 text-white rounded-xl font-medium hover:bg-sky-600 transition-colors shadow-sm" id="assign-service-btn">
          <Plus size={18} />
          Assign Service
        </button>
      </div>

      <SearchBar
        placeholder=""
        onChange={() => {}}
        filters={[
          {
            key: 'status', label: 'All Status', value: statusFilter,
            options: [
              { value: 'pending', label: 'Pending' },
              { value: 'assigned', label: 'Assigned' },
              { value: 'in-progress', label: 'In Progress' },
              { value: 'completed', label: 'Completed' },
            ],
          },
        ]}
        onFilterChange={handleFilterChange}
      />

      <DataTable columns={columns} data={services} isLoading={servicesLoading} emptyMessage="No services found" />

      {servicePagination && (
        <Pagination
          currentPage={servicePagination.page}
          totalPages={servicePagination.totalPages}
          totalItems={servicePagination.total}
          itemsPerPage={servicePagination.limit}
          onPageChange={setPage}
        />
      )}

      {/* Assign Service Modal */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Assign New Service"
        size="lg"
        footer={
          <>
            <button onClick={() => setAssignModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancel</button>
            <button onClick={handleAssign} disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-white bg-sky-500 rounded-xl hover:bg-sky-600 transition-colors disabled:opacity-50">
              {isSubmitting ? 'Assigning...' : 'Assign Service'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{formError}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Client *</label>
              <select value={formData.clientId} onChange={(e) => setFormData({ ...formData, clientId: e.target.value })} className="input-field">
                <option value="">Select client...</option>
                {clients.map((c) => (
                  <option key={c._id} value={c._id}>{c.name} — {c.email}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Employee *</label>
              <select value={formData.employeeId} onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })} className="input-field">
                <option value="">Select employee...</option>
                {employees.map((e) => (
                  <option key={e._id} value={e._id}>{e.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Scheduled Date *</label>
            <input type="datetime-local" value={formData.scheduledDate} onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })} className="input-field" min={new Date().toISOString().slice(0, 16)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Issue Description</label>
            <textarea value={formData.issueDescription} onChange={(e) => setFormData({ ...formData, issueDescription: e.target.value })} className="input-field" rows={3} placeholder="Describe the issue..." />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ServiceManagement;
