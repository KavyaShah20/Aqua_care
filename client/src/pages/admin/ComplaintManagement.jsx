import { useState, useEffect, useCallback } from 'react';
import { UserCog, Calendar } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import useAdminStore from '../../store/adminStore';
import DataTable from '../../components/ui/DataTable';
import SearchBar from '../../components/ui/SearchBar';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import StatusBadge from '../../components/ui/StatusBadge';
import Dropdown from '../../components/ui/Dropdown';

const assignComplaintSchema = yup.object({
  employeeId: yup.string().required('Employee is required'),
  scheduledDate: yup
    .string()
    .required('Scheduled date is required'),
  issueDescription: yup.string().trim().max(1000, 'Description cannot exceed 1000 characters').optional(),
});

const ComplaintManagement = () => {
  const {
    complaints, complaintPagination, complaintsLoading,
    fetchComplaints, assignComplaint,
    employees, fetchEmployees,
  } = useAdminStore();

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit: handleHookSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(assignComplaintSchema),
    defaultValues: {
      employeeId: '', scheduledDate: '', issueDescription: '',
    },
  });

  const loadComplaints = useCallback(() => {
    fetchComplaints({ status: statusFilter, page, limit: 10 });
  }, [fetchComplaints, statusFilter, page]);

  useEffect(() => { loadComplaints(); }, [loadComplaints]);

  const handleFilterChange = (key, value) => {
    if (key === 'status') setStatusFilter(value);
    setPage(1);
  };

  const openAssignModal = async (complaint) => {
    setSelectedComplaint(complaint);
    reset({ employeeId: '', scheduledDate: '', issueDescription: '' });
    setFormError('');
    // Load employees for dropdown
    try {
      await fetchEmployees({ status: 'active', limit: 100 });
    } catch {}
    setAssignModalOpen(true);
  };

  const onSubmit = async (data) => {
    setFormError('');
    try {
      await assignComplaint(selectedComplaint._id, data);
      setAssignModalOpen(false);
      loadComplaints();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Assignment failed');
    }
  };

  const columns = [
    {
      key: 'client',
      label: 'Client',
      render: (val) => (
        <div>
          <p className="font-medium text-slate-800">{val?.name || 'N/A'}</p>
          <p className="text-xs text-slate-400">{val?.email}</p>
        </div>
      ),
    },
    {
      key: 'issueDetails',
      label: 'Issue',
      render: (val) => (
        <p className="text-slate-600 max-w-xs truncate" title={val}>
          {val || '—'}
        </p>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'createdAt',
      label: 'Reported',
      render: (val) => (
        <span className="text-slate-500 text-sm">
          {val ? new Date(val).toLocaleDateString() : '—'}
        </span>
      ),
    },
    {
      key: 'assignedService',
      label: 'Assigned To',
      render: (val) => val?.employee ? (
        <span className="text-sm text-slate-600">{val.employee.name}</span>
      ) : (
        <span className="text-slate-400 text-sm">Unassigned</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        row.status === 'open' ? (
          <button
            onClick={(e) => { e.stopPropagation(); openAssignModal(row); }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 text-sky-600 rounded-lg text-sm font-medium hover:bg-sky-100 transition-colors"
          >
            <UserCog size={14} />
            Assign
          </button>
        ) : null
      ),
    },
  ];

  return (
    <div className="space-y-6" id="complaint-management">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Complaints</h2>
        <p className="text-sm text-slate-500 mt-1">View and assign client complaints</p>
      </div>

      <SearchBar
        placeholder=""
        onChange={() => {}}
        filters={[
          {
            key: 'status', label: 'All Status', value: statusFilter,
            options: [
              { value: 'open', label: 'Open' },
              { value: 'assigned', label: 'Assigned' },
              { value: 'resolved', label: 'Resolved' },
            ],
          },
        ]}
        onFilterChange={handleFilterChange}
      />

      <DataTable columns={columns} data={complaints} isLoading={complaintsLoading} emptyMessage="No complaints found" />

      {complaintPagination && (
        <Pagination
          currentPage={complaintPagination.page}
          totalPages={complaintPagination.totalPages}
          totalItems={complaintPagination.total}
          itemsPerPage={complaintPagination.limit}
          onPageChange={setPage}
        />
      )}

      {/* Assign Modal */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Assign Complaint to Employee"
        footer={
          <>
            <button onClick={() => setAssignModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancel</button>
            <button onClick={handleHookSubmit(onSubmit)} disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-white bg-sky-500 rounded-xl hover:bg-sky-600 transition-colors disabled:opacity-50">
              {isSubmitting ? 'Assigning...' : 'Assign & Create Service'}
            </button>
          </>
        }
      >
        <form onSubmit={handleHookSubmit(onSubmit)} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{formError}</div>
          )}

          {/* Complaint Info */}
          <div className="p-4 bg-slate-50 rounded-xl">
            <p className="text-sm font-medium text-slate-700 mb-1">Complaint from: {selectedComplaint?.client?.name}</p>
            <p className="text-sm text-slate-500">{selectedComplaint?.issueDetails}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Select Employee *</label>
            <Dropdown
              placeholder="Choose an employee..."
              error={errors.employeeId?.message}
              searchable={true}
              options={employees.map((emp) => ({
                value: emp._id,
                label: `${emp.name} — ${emp.email}`,
              }))}
              id="assign-employee-select"
              {...register('employeeId')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <Calendar size={14} className="inline mr-1" />
              Scheduled Date *
            </label>
            <input
              type="datetime-local"
              className={`input-field ${errors.scheduledDate ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
              min={new Date().toISOString().slice(0, 16)}
              {...register('scheduledDate')}
            />
            {errors.scheduledDate && <p className="text-red-500 text-xs mt-1">{errors.scheduledDate.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Issue Description</label>
            <textarea
              className={`input-field ${errors.issueDescription ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : ''}`}
              rows={3}
              placeholder="Optionally describe the issue for the service record..."
              {...register('issueDescription')}
            />
            {errors.issueDescription && <p className="text-red-500 text-xs mt-1">{errors.issueDescription.message}</p>}
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ComplaintManagement;
