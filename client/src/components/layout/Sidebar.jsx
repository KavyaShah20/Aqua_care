import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCog,
  MessageSquareWarning,
  Wrench,
  FileBarChart2,
  Package,
  Bell,
  ChevronLeft,
  ChevronRight,
  Droplets,
  CalendarClock,
} from 'lucide-react';

const navItems = [
  { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/admin/employees', label: 'Employees', icon: UserCog },
  { path: '/admin/clients', label: 'Clients', icon: Users },
  { path: '/admin/complaints', label: 'Complaints', icon: MessageSquareWarning },
  { path: '/admin/services', label: 'Services', icon: Wrench },
  { path: '/admin/schedule-requests', label: 'Schedule Requests', icon: CalendarClock },
  { path: '/admin/reports', label: 'Reports', icon: FileBarChart2 },
  { path: '/admin/parts', label: 'Parts', icon: Package },
  { path: '/admin/notifications', label: 'Notifications', icon: Bell },
];

const Sidebar = ({ isCollapsed, onToggle }) => {
  const location = useLocation();

  return (
    <aside
      className={`fixed left-0 top-0 h-full bg-slate-900 text-white z-40 transition-all duration-300 ${
        isCollapsed ? 'w-[72px]' : 'w-64'
      }`}
      id="admin-sidebar"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-slate-800">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 shrink-0">
          <Droplets size={22} className="text-white" />
        </div>
        {!isCollapsed && (
          <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">
            AquaCare
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="mt-4 px-3 flex flex-col gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-sky-500/15 text-sky-400'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
              title={isCollapsed ? item.label : undefined}
              id={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <Icon
                size={20}
                className={`shrink-0 transition-colors ${
                  isActive ? 'text-sky-400' : 'text-slate-500 group-hover:text-slate-300'
                }`}
              />
              {!isCollapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <button
        onClick={onToggle}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
        id="sidebar-toggle"
      >
        {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>
    </aside>
  );
};

export default Sidebar;
