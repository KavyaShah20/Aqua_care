import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Wrench, MessageSquareWarning, Clock, Settings, CalendarClock } from 'lucide-react';
import { motion } from 'framer-motion';
import useNotificationStore from '../../store/notificationStore';
import Pagination from '../../components/ui/Pagination';

const typeIcons = {
  service: <Wrench size={18} />,
  complaint: <MessageSquareWarning size={18} />,
  reminder: <Clock size={18} />,
  system: <Settings size={18} />,
  'schedule-change': <CalendarClock size={18} />,
};

const typeColors = {
  service: 'bg-sky-50 text-sky-500',
  complaint: 'bg-red-50 text-red-500',
  reminder: 'bg-amber-50 text-amber-500',
  system: 'bg-slate-100 text-slate-500',
  'schedule-change': 'bg-indigo-50 text-indigo-500',
};

const NotificationCenter = () => {
  const {
    notifications, pagination, isLoading,
    fetchNotifications, markAsRead, markAllAsRead, unreadCount,
  } = useNotificationStore();

  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState('');
  const [readFilter, setReadFilter] = useState('');

  useEffect(() => {
    fetchNotifications({ page, limit: 20, type: typeFilter || undefined, read: readFilter || undefined });
  }, [fetchNotifications, page, typeFilter, readFilter]);

  const handleMarkRead = async (id) => {
    try {
      await markAsRead(id);
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
    } catch {}
  };

  const formatTime = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString();
  };

  return (
    <div className="space-y-6" id="notification-center">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Notifications</h2>
          <p className="text-sm text-slate-500 mt-1">
            {unreadCount > 0 ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-2 px-4 py-2.5 bg-sky-50 text-sky-600 rounded-xl font-medium hover:bg-sky-100 transition-colors"
          >
            <CheckCheck size={18} />
            Mark All as Read
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
        >
          <option value="">All Types</option>
          <option value="service">Service</option>
          <option value="complaint">Complaint</option>
          <option value="reminder">Reminder</option>
          <option value="schedule-change">Schedule Change</option>
          <option value="system">System</option>
        </select>
        <select
          value={readFilter}
          onChange={(e) => { setReadFilter(e.target.value); setPage(1); }}
          className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
        >
          <option value="">All</option>
          <option value="false">Unread</option>
          <option value="true">Read</option>
        </select>
      </div>

      {/* Notifications List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-16 text-center shadow-sm">
          <Bell size={48} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-600 mb-1">No Notifications</h3>
          <p className="text-sm text-slate-400">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notification, index) => (
            <motion.div
              key={notification._id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.03 }}
              className={`flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                notification.isRead
                  ? 'bg-white border-slate-100 hover:bg-slate-50'
                  : 'bg-sky-50/50 border-sky-100 hover:bg-sky-50'
              }`}
              onClick={() => !notification.isRead && handleMarkRead(notification._id)}
            >
              <div className={`p-2.5 rounded-xl shrink-0 ${typeColors[notification.type] || typeColors.system}`}>
                {typeIcons[notification.type] || typeIcons.system}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className={`text-sm ${notification.isRead ? 'text-slate-600' : 'font-semibold text-slate-800'}`}>
                    {notification.title}
                  </h4>
                  <span className="text-xs text-slate-400 shrink-0">
                    {formatTime(notification.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-0.5">{notification.message}</p>
              </div>

              {!notification.isRead && (
                <div className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0 mt-1.5" />
              )}
            </motion.div>
          ))}
        </div>
      )}

      {pagination && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          itemsPerPage={pagination.limit}
          onPageChange={setPage}
        />
      )}
    </div>
  );
};

export default NotificationCenter;
