import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';
import ProtectedRoute from './guards/ProtectedRoute';

// Global UI Components
import ToastContainer from './components/ui/ToastContainer';
import LoadingBar from './components/ui/LoadingBar';
import Loader from './components/ui/Loader';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

// Admin Layout & Pages
import AdminLayout from './components/layout/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import EmployeeManagement from './pages/admin/EmployeeManagement';
import ClientManagement from './pages/admin/ClientManagement';
import ComplaintManagement from './pages/admin/ComplaintManagement';
import ServiceManagement from './pages/admin/ServiceManagement';
import ScheduleRequests from './pages/admin/ScheduleRequests';
import Reports from './pages/admin/Reports';
import PartsManagement from './pages/admin/PartsManagement';
import NotificationCenter from './pages/admin/NotificationCenter';

// Placeholder dashboard pages (will be built in Phase 5)
const ClientDashboard = () => (
  <div className="min-h-screen bg-slate-50 p-8">
    <div className="max-w-4xl mx-auto card">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Client Dashboard</h1>
      <p className="text-slate-500">Welcome! Full dashboard coming in Phase 5.</p>
    </div>
  </div>
);

const EmployeeDashboard = () => (
  <div className="min-h-screen bg-slate-50 p-8">
    <div className="max-w-4xl mx-auto card">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Employee Dashboard</h1>
      <p className="text-slate-500">Welcome! Full dashboard coming in Phase 5.</p>
    </div>
  </div>
);

const Unauthorized = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50">
    <div className="text-center card max-w-md">
      <h1 className="text-4xl font-bold text-red-500 mb-2">403</h1>
      <p className="text-slate-600 mb-4">You don&apos;t have permission to access this page.</p>
      <a href="/" className="btn-primary inline-block">Go Home</a>
    </div>
  </div>
);

function App() {
  const initialize = useAuthStore((s) => s.initialize);
  const isLoading = useAuthStore((s) => s.isLoading);

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader size={36} variant="page" label="Initializing AquaCare..." />
      </div>
    );
  }

  return (
    <>
      <LoadingBar />
      <ToastContainer />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Admin routes — nested under AdminLayout */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="employees" element={<EmployeeManagement />} />
        <Route path="clients" element={<ClientManagement />} />
        <Route path="complaints" element={<ComplaintManagement />} />
        <Route path="services" element={<ServiceManagement />} />
        <Route path="schedule-requests" element={<ScheduleRequests />} />
        <Route path="reports" element={<Reports />} />
        <Route path="parts" element={<PartsManagement />} />
        <Route path="notifications" element={<NotificationCenter />} />
      </Route>

      {/* Client routes */}
      <Route
        path="/client/dashboard"
        element={
          <ProtectedRoute allowedRoles={['client']}>
            <ClientDashboard />
          </ProtectedRoute>
        }
      />

      {/* Employee routes */}
      <Route
        path="/employee/dashboard"
        element={
          <ProtectedRoute allowedRoles={['employee']}>
            <EmployeeDashboard />
          </ProtectedRoute>
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}

export default App;
