import { useState, useEffect, useCallback } from 'react';
import { Plus, Calendar, Filter, Edit, Trash, Wrench } from 'lucide-react';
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

const assignServiceSchema = yup.object({
  clientId: yup.string().required('Client is required'),
  employeeId: yup.string().required('Employee is required'),
  scheduledDate: yup
    .string()
    .required('Scheduled date is required'),
  issueDescription: yup.string().trim().max(1000, 'Description cannot exceed 1000 characters').optional(),
});

const ServiceManagement = () => {
  const {
    services, servicePagination, servicesLoading,
    fetchServices, assignService, updateService,
    employees, fetchEmployees,
    clients, fetchClients,
    parts, fetchParts,
  } = useAdminStore();

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [formError, setFormError] = useState('');

  // Edit Service states
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [editForm, setEditForm] = useState({
    status: '',
    employeeId: '',
    scheduledDate: '',
    issueDescription: '',
    workDone: '',
    partsUsed: [], // { partId: '', quantity: 1, unitCost: 0, name: '', partNumber: '' }
    totalCost: 0,
    paymentCollected: 0,
    paymentStatus: 'unpaid',
    nextServiceDate: '',
  });
  const [selectedPartId, setSelectedPartId] = useState('');
  const [selectedPartQty, setSelectedPartQty] = useState(1);

  const {
    register,
    handleSubmit: handleHookSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(assignServiceSchema),
    defaultValues: {
      clientId: '', employeeId: '', scheduledDate: '', issueDescription: '',
    },
  });

  const loadServices = useCallback(() => {
    fetchServices({ status: statusFilter, page, limit: 10 });
  }, [fetchServices, statusFilter, page]);

  useEffect(() => {
    loadServices();
    fetchParts({ limit: 100 }).catch(() => {});
  }, [loadServices, fetchParts]);

  const handleFilterChange = (key, value) => {
    if (key === 'status') setStatusFilter(value);
    setPage(1);
  };

  const openAssignModal = async () => {
    reset({ clientId: '', employeeId: '', scheduledDate: '', issueDescription: '' });
    setFormError('');
    try {
      await Promise.all([
        fetchEmployees({ status: 'active', limit: 100 }),
        fetchClients({ status: 'active', limit: 100 }),
      ]);
    } catch {}
    setAssignModalOpen(true);
  };

  const onSubmit = async (data) => {
    setFormError('');
    try {
      // Strip empty optional strings so they don't trigger Joi validation
      const payload = { ...data };
      if (!payload.issueDescription?.trim()) {
        delete payload.issueDescription;
      }
      await assignService(payload);
      setAssignModalOpen(false);
      loadServices();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Assignment failed');
    }
  };

  const openEditModal = async (service) => {
    setEditingService(service);
    setFormError('');
    try {
      await Promise.all([
        fetchEmployees({ status: 'active', limit: 100 }),
        fetchParts({ limit: 100 }),
      ]);
    } catch {}

    const formattedDate = service.scheduledDate
      ? new Date(service.scheduledDate).toISOString().slice(0, 16)
      : '';
    const formattedNextDate = service.nextServiceDate
      ? new Date(service.nextServiceDate).toISOString().split('T')[0]
      : '';

    const mappedParts = (service.partsUsed || []).map((item) => ({
      partId: item.part?._id || item.part,
      name: item.part?.name || 'Unknown Part',
      partNumber: item.part?.partNumber || '',
      quantity: item.quantity,
      unitCost: item.unitCost,
    }));

    setEditForm({
      status: service.status || 'pending',
      employeeId: service.employee?._id || service.employee || '',
      scheduledDate: formattedDate,
      issueDescription: service.issueDescription || '',
      workDone: service.workDone || '',
      partsUsed: mappedParts,
      totalCost: service.totalCost || 0,
      paymentCollected: service.paymentCollected || 0,
      paymentStatus: service.paymentStatus || 'unpaid',
      nextServiceDate: formattedNextDate,
    });
    setSelectedPartId('');
    setSelectedPartQty(1);
    setEditModalOpen(true);
  };

  const inferPaymentStatus = (total, collected) => {
    if (collected === 0) return 'unpaid';
    if (collected >= total) return 'paid';
    return 'partial';
  };

  const handleAddPart = () => {
    if (!selectedPartId) return;
    const partObj = parts.find((p) => p._id === selectedPartId);
    if (!partObj) return;

    const existingIndex = editForm.partsUsed.findIndex((p) => p.partId === selectedPartId);
    let updatedParts = [...editForm.partsUsed];

    if (existingIndex > -1) {
      updatedParts[existingIndex].quantity += Number(selectedPartQty);
    } else {
      updatedParts.push({
        partId: partObj._id,
        name: partObj.name,
        partNumber: partObj.partNumber,
        quantity: Number(selectedPartQty),
        unitCost: partObj.unitCost,
      });
    }

    const partsCost = updatedParts.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
    const newTotal = partsCost;
    const paymentStatus = inferPaymentStatus(newTotal, editForm.paymentCollected);

    setEditForm((prev) => ({
      ...prev,
      partsUsed: updatedParts,
      totalCost: newTotal,
      paymentStatus,
    }));

    setSelectedPartId('');
    setSelectedPartQty(1);
  };

  const handleRemovePart = (partId) => {
    const updatedParts = editForm.partsUsed.filter((p) => p.partId !== partId);
    const partsCost = updatedParts.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
    const newTotal = partsCost;
    const paymentStatus = inferPaymentStatus(newTotal, editForm.paymentCollected);

    setEditForm((prev) => ({
      ...prev,
      partsUsed: updatedParts,
      totalCost: newTotal,
      paymentStatus,
    }));
  };

  const handleTotalCostChange = (val) => {
    const cost = Number(val);
    const paymentStatus = inferPaymentStatus(cost, editForm.paymentCollected);
    setEditForm((prev) => ({
      ...prev,
      totalCost: cost,
      paymentStatus,
    }));
  };

  const handlePaymentCollectedChange = (val) => {
    const collected = Number(val);
    const paymentStatus = inferPaymentStatus(editForm.totalCost, collected);
    setEditForm((prev) => ({
      ...prev,
      paymentCollected: collected,
      paymentStatus,
    }));
  };

  const handleStatusChange = (status) => {
    let nextDate = editForm.nextServiceDate;
    if (status === 'completed' && !nextDate) {
      const frequencyDays = editingService?.client?.amcPlan?.serviceFrequencyDays || 90;
      const baseDate = editForm.scheduledDate ? new Date(editForm.scheduledDate) : new Date();
      baseDate.setDate(baseDate.getDate() + frequencyDays);
      nextDate = baseDate.toISOString().split('T')[0];
    }
    setEditForm((prev) => ({
      ...prev,
      status,
      nextServiceDate: status === 'completed' ? nextDate : prev.nextServiceDate,
    }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (editForm.status === 'completed' && !editForm.workDone.trim()) {
      setFormError('Work done description is required when service is completed');
      return;
    }
    try {
      const payload = {
        status: editForm.status,
        employeeId: editForm.employeeId || null,
        scheduledDate: editForm.scheduledDate,
        issueDescription: editForm.issueDescription,
        workDone: editForm.workDone,
        partsUsed: editForm.partsUsed.map((p) => ({
          part: p.partId,
          quantity: p.quantity,
          unitCost: p.unitCost,
        })),
        totalCost: Number(editForm.totalCost),
        paymentCollected: Number(editForm.paymentCollected),
        paymentStatus: editForm.paymentStatus,
        nextServiceDate: editForm.nextServiceDate || null,
      };

      await updateService(editingService._id, payload);
      setEditModalOpen(false);
      loadServices();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Update failed');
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
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <button
          onClick={(e) => { e.stopPropagation(); openEditModal(row); }}
          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-50 transition-colors"
          title="Update Service Visit"
        >
          <Edit size={16} />
        </button>
      ),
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
            <button onClick={handleHookSubmit(onSubmit)} disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-white bg-sky-500 rounded-xl hover:bg-sky-600 transition-colors disabled:opacity-50">
              {isSubmitting ? 'Assigning...' : 'Assign Service'}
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
              <label className="block text-sm font-medium text-slate-700 mb-1">Client *</label>
              <Dropdown
                placeholder="Select client..."
                error={errors.clientId?.message}
                searchable={true}
                options={clients.map((c) => ({
                  value: c._id,
                  label: `${c.name} — ${c.email}`,
                }))}
                {...register('clientId')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Employee *</label>
              <Dropdown
                placeholder="Select employee..."
                error={errors.employeeId?.message}
                searchable={true}
                options={employees.map((e) => ({
                  value: e._id,
                  label: e.name,
                }))}
                {...register('employeeId')}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Scheduled Date *</label>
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
              placeholder="Describe the issue..."
              {...register('issueDescription')}
            />
            {errors.issueDescription && <p className="text-red-500 text-xs mt-1">{errors.issueDescription.message}</p>}
          </div>
        </form>
      </Modal>

      {/* Update Service Visit Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Update Service Visit"
        size="xl"
        footer={
          <>
            <button onClick={() => setEditModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancel</button>
            <button onClick={handleEditSubmit} className="px-4 py-2 text-sm font-medium text-white bg-sky-500 rounded-xl hover:bg-sky-600 transition-colors">
              Save Changes
            </button>
          </>
        }
      >
        <form onSubmit={handleEditSubmit} className="space-y-6">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{formError}</div>
          )}

          {/* AMC Plan Status Badge at Top */}
          {editingService?.client?.amcPlan ? (
            <div className={`p-4 rounded-xl border flex flex-col sm:flex-row justify-between sm:items-center gap-3 ${
              new Date(editingService.client.amcExpiry) >= new Date()
                ? 'bg-sky-50/50 border-sky-100'
                : 'bg-rose-50/50 border-rose-100'
            }`}>
              <div>
                <p className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                  <Wrench size={16} className={new Date(editingService.client.amcExpiry) >= new Date() ? 'text-sky-500' : 'text-rose-500'} />
                  AMC Plan: {editingService.client.amcPlan.name} Plan
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Expiry: {new Date(editingService.client.amcExpiry).toLocaleDateString()}
                  {new Date(editingService.client.amcExpiry) < new Date() && (
                    <span className="text-rose-600 font-medium ml-1.5">(Plan Expired!)</span>
                  )}
                </p>
              </div>
              <div className="text-xs text-slate-600 sm:text-right">
                <span className="font-medium block text-sky-700">Covers routine service & filter changes</span>
                <span className="text-slate-400 block mt-0.5">Frequency: Every {editingService.client.amcPlan.serviceFrequencyDays} days</span>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2">
              <span className="text-sm font-medium text-slate-500">No active AMC plan coverage for this client. Standard rates apply.</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Service Status *</label>
              <Dropdown
                value={editForm.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                options={[
                  { value: 'pending', label: 'Pending' },
                  { value: 'assigned', label: 'Assigned' },
                  { value: 'in-progress', label: 'In Progress' },
                  { value: 'completed', label: 'Completed' },
                ]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Assign Technician *</label>
              <Dropdown
                placeholder="Unassigned"
                value={editForm.employeeId}
                onChange={(e) => setEditForm({ ...editForm, employeeId: e.target.value })}
                showClearOption={true}
                clearOptionLabel="Unassigned"
                searchable={true}
                options={employees.map((emp) => ({
                  value: emp._id,
                  label: emp.name,
                }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Scheduled Date *</label>
              <input
                type="datetime-local"
                className="input-field"
                value={editForm.scheduledDate}
                onChange={(e) => setEditForm({ ...editForm, scheduledDate: e.target.value })}
              />
            </div>
            {editForm.status === 'completed' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Next Routine Service Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={editForm.nextServiceDate}
                  onChange={(e) => setEditForm({ ...editForm, nextServiceDate: e.target.value })}
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Issue Description</label>
            <textarea
              className="input-field"
              rows={2}
              value={editForm.issueDescription}
              onChange={(e) => setEditForm({ ...editForm, issueDescription: e.target.value })}
            />
          </div>

          {editForm.status === 'completed' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Work Done Description *</label>
              <textarea
                className="input-field"
                rows={2}
                placeholder="Details of repair, service, or filters replaced..."
                value={editForm.workDone}
                onChange={(e) => setEditForm({ ...editForm, workDone: e.target.value })}
                required
              />
            </div>
          )}

          {/* Parts Section */}
          <div className="border-t border-slate-100 pt-6">
            <h4 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-1">
              <Wrench size={16} />
              Parts Used in Service
            </h4>

            {/* Dynamic Add Part Field */}
            <div className="flex flex-col sm:flex-row items-end gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 mb-4">
              <div className="flex-1 w-full">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Select Part</label>
                <Dropdown
                  placeholder="Select a part to add..."
                  value={selectedPartId}
                  onChange={(e) => setSelectedPartId(e.target.value)}
                  showClearOption={true}
                  clearOptionLabel="Select a part to add..."
                  searchable={true}
                  options={parts.map((p) => ({
                    value: p._id,
                    label: `${p.name} (${p.partNumber}) — ₹${p.unitCost}`,
                  }))}
                />
              </div>
              <div className="w-full sm:w-28">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Quantity</label>
                <input
                  type="number"
                  min="1"
                  className="input-field text-sm"
                  value={selectedPartQty}
                  onChange={(e) => setSelectedPartQty(e.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={handleAddPart}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-medium transition-colors w-full sm:w-auto"
              >
                Add Part
              </button>
            </div>

            {/* Added Parts Table */}
            {editForm.partsUsed.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-slate-100">
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-2 text-left font-semibold text-slate-600">Part</th>
                      <th className="px-4 py-2 text-center font-semibold text-slate-600">Qty</th>
                      <th className="px-4 py-2 text-right font-semibold text-slate-600">Unit Cost</th>
                      <th className="px-4 py-2 text-right font-semibold text-slate-600">Subtotal</th>
                      <th className="px-4 py-2 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {editForm.partsUsed.map((item) => (
                      <tr key={item.partId} className="hover:bg-slate-50/50">
                        <td className="px-4 py-2 text-slate-800 font-medium">
                          {item.name} <span className="text-xs text-slate-400 block font-normal">{item.partNumber}</span>
                        </td>
                        <td className="px-4 py-2 text-center text-slate-600 font-medium">{item.quantity}</td>
                        <td className="px-4 py-2 text-right text-slate-600">₹{item.unitCost.toLocaleString()}</td>
                        <td className="px-4 py-2 text-right text-slate-800 font-semibold">₹{(item.quantity * item.unitCost).toLocaleString()}</td>
                        <td className="px-4 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemovePart(item.partId)}
                            className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors"
                          >
                            <Trash size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic bg-slate-50/50 p-3 rounded-lg text-center">No parts recorded for this visit yet.</p>
            )}
          </div>

          {/* Payment Section */}
          <div className="border-t border-slate-100 pt-6">
            <h4 className="text-sm font-bold text-slate-800 mb-3">Billing & Payment Details</h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Total Cost (₹)</label>
                <input
                  type="number"
                  min="0"
                  className="input-field"
                  value={editForm.totalCost}
                  onChange={(e) => handleTotalCostChange(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Payment Collected (₹)</label>
                <input
                  type="number"
                  min="0"
                  className="input-field"
                  value={editForm.paymentCollected}
                  onChange={(e) => handlePaymentCollectedChange(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Remaining Balance (₹)</label>
                <input
                  type="text"
                  className="input-field bg-slate-50 text-slate-500 font-medium border-slate-200 cursor-not-allowed"
                  value={`₹${(editForm.totalCost - editForm.paymentCollected).toLocaleString()}`}
                  disabled
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Payment Status</label>
                <Dropdown
                  value={editForm.paymentStatus}
                  onChange={(e) => setEditForm({ ...editForm, paymentStatus: e.target.value })}
                  options={[
                    { value: 'unpaid', label: 'Unpaid' },
                    { value: 'partial', label: 'Partial' },
                    { value: 'paid', label: 'Paid' },
                    { value: 'covered-by-plan', label: 'Covered by Plan' },
                  ]}
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Note: Status defaults based on math, but is fully editable so the admin has the ultimate right to mark it paid, partial, or covered by plan.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ServiceManagement;
