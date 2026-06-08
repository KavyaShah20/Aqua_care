import { useEffect, useState } from 'react';
import { CalendarClock, Check, X, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';
import useAdminStore from '../../store/adminStore';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';

const ScheduleRequests = () => {
  const {
    scheduleRequests, scheduleRequestsLoading,
    fetchScheduleRequests, respondToScheduleRequest,
  } = useAdminStore();

  const [respondModalOpen, setRespondModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [adminResponse, setAdminResponse] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchScheduleRequests();
  }, [fetchScheduleRequests]);

  const openRespondModal = (request, action) => {
    setSelectedRequest({ ...request, action });
    setAdminResponse('');
    setRespondModalOpen(true);
  };

  const handleRespond = async () => {
    if (!selectedRequest) return;
    setIsSubmitting(true);
    try {
      await respondToScheduleRequest(
        selectedRequest.serviceId,
        selectedRequest.requestId,
        {
          action: selectedRequest.action,
          adminResponse,
        }
      );
      setRespondModalOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (scheduleRequestsLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6" id="schedule-requests">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Schedule Change Requests</h2>
        <p className="text-sm text-slate-500 mt-1">
          Review and approve/reject schedule change requests from clients and employees
        </p>
      </div>

      {scheduleRequests.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-16 text-center shadow-sm">
          <CalendarClock size={48} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-600 mb-1">No Pending Requests</h3>
          <p className="text-sm text-slate-400">All schedule change requests have been processed.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {scheduleRequests.map((req, index) => (
            <motion.div
              key={`${req.serviceId}-${req.requestId}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusBadge status="pending" size="xs" />
                    <span className="text-xs text-slate-400">
                      Service #{req.serviceId?.toString().slice(-6)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                    <div>
                      <p className="text-xs text-slate-400 mb-0.5">Requested By</p>
                      <p className="text-sm font-medium text-slate-700">
                        {req.requestedBy?.name || 'N/A'}
                        <span className="text-xs text-slate-400 ml-1">({req.requestedBy?.role})</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-0.5">Reason</p>
                      <p className="text-sm text-slate-600">{req.reason}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-0.5">Current Date</p>
                      <p className="text-sm text-slate-600">
                        {req.currentScheduledDate
                          ? new Date(req.currentScheduledDate).toLocaleDateString('en-IN', {
                              weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
                            })
                          : 'Not set'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-0.5">Requested Date</p>
                      <p className="text-sm font-medium text-sky-600">
                        {new Date(req.requestedDate).toLocaleDateString('en-IN', {
                          weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                    <span>Client: {req.client?.name || 'N/A'}</span>
                    <span>•</span>
                    <span>Employee: {req.employee?.name || 'N/A'}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => openRespondModal(req, 'approved')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-sm font-medium hover:bg-emerald-100 transition-colors"
                  >
                    <Check size={16} />
                    Approve
                  </button>
                  <button
                    onClick={() => openRespondModal(req, 'rejected')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors"
                  >
                    <X size={16} />
                    Reject
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Respond Modal */}
      <Modal
        isOpen={respondModalOpen}
        onClose={() => setRespondModalOpen(false)}
        title={selectedRequest?.action === 'approved' ? 'Approve Schedule Change' : 'Reject Schedule Change'}
        footer={
          <>
            <button onClick={() => setRespondModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">Cancel</button>
            <button
              onClick={handleRespond}
              disabled={isSubmitting}
              className={`px-4 py-2 text-sm font-medium text-white rounded-xl transition-colors disabled:opacity-50 ${
                selectedRequest?.action === 'approved'
                  ? 'bg-emerald-500 hover:bg-emerald-600'
                  : 'bg-red-500 hover:bg-red-600'
              }`}
            >
              {isSubmitting
                ? 'Processing...'
                : selectedRequest?.action === 'approved'
                ? 'Approve & Notify'
                : 'Reject & Notify'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-xl space-y-2">
            <p className="text-sm">
              <span className="text-slate-500">Requested by:</span>{' '}
              <span className="font-medium text-slate-700">{selectedRequest?.requestedBy?.name}</span>
            </p>
            <p className="text-sm">
              <span className="text-slate-500">New date:</span>{' '}
              <span className="font-medium text-sky-600">
                {selectedRequest?.requestedDate
                  ? new Date(selectedRequest.requestedDate).toLocaleDateString()
                  : 'N/A'}
              </span>
            </p>
            <p className="text-sm">
              <span className="text-slate-500">Reason:</span>{' '}
              <span className="text-slate-600">{selectedRequest?.reason}</span>
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <MessageSquare size={14} className="inline mr-1" />
              Admin Response (optional)
            </label>
            <textarea
              value={adminResponse}
              onChange={(e) => setAdminResponse(e.target.value)}
              className="input-field"
              rows={3}
              placeholder={
                selectedRequest?.action === 'approved'
                  ? 'Any notes for the client/employee...'
                  : 'Reason for rejection...'
              }
            />
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
            <strong>Note:</strong> Both the client and employee will be notified via in-app notification and email.
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ScheduleRequests;
