import { create } from 'zustand';
import * as adminService from '../services/adminService';

const useAdminStore = create((set, get) => ({
  // Dashboard
  dashboardData: null,
  dashboardLoading: false,

  fetchDashboard: async () => {
    set({ dashboardLoading: true });
    try {
      const { data } = await adminService.fetchDashboard();
      set({ dashboardData: data.data, dashboardLoading: false });
    } catch (error) {
      set({ dashboardLoading: false });
      throw error;
    }
  },

  // Employees
  employees: [],
  employeePagination: null,
  employeesLoading: false,

  fetchEmployees: async (params = {}) => {
    set({ employeesLoading: true });
    try {
      const { data } = await adminService.fetchEmployees(params);
      set({
        employees: data.data.employees,
        employeePagination: data.data.pagination,
        employeesLoading: false,
      });
    } catch (error) {
      set({ employeesLoading: false });
      throw error;
    }
  },

  createEmployee: async (employeeData) => {
    const { data } = await adminService.createEmployee(employeeData);
    return data;
  },

  updateEmployee: async (id, employeeData) => {
    const { data } = await adminService.updateEmployee(id, employeeData);
    return data;
  },

  toggleEmployeeStatus: async (id) => {
    const { data } = await adminService.toggleEmployeeStatus(id);
    // Update local state
    set((state) => ({
      employees: state.employees.map((emp) =>
        emp._id === id ? { ...emp, isActive: !emp.isActive } : emp
      ),
    }));
    return data;
  },

  // Clients
  clients: [],
  clientPagination: null,
  clientsLoading: false,

  fetchClients: async (params = {}) => {
    set({ clientsLoading: true });
    try {
      const { data } = await adminService.fetchClients(params);
      set({
        clients: data.data.clients,
        clientPagination: data.data.pagination,
        clientsLoading: false,
      });
    } catch (error) {
      set({ clientsLoading: false });
      throw error;
    }
  },

  createClient: async (clientData) => {
    const { data } = await adminService.createClient(clientData);
    return data;
  },

  updateClient: async (id, clientData) => {
    const { data } = await adminService.updateClient(id, clientData);
    return data;
  },

  toggleClientStatus: async (id) => {
    const { data } = await adminService.toggleClientStatus(id);
    set((state) => ({
      clients: state.clients.map((c) =>
        c._id === id ? { ...c, isActive: !c.isActive } : c
      ),
    }));
    return data;
  },

  // Complaints
  complaints: [],
  complaintPagination: null,
  complaintsLoading: false,

  fetchComplaints: async (params = {}) => {
    set({ complaintsLoading: true });
    try {
      const { data } = await adminService.fetchComplaints(params);
      set({
        complaints: data.data.complaints,
        complaintPagination: data.data.pagination,
        complaintsLoading: false,
      });
    } catch (error) {
      set({ complaintsLoading: false });
      throw error;
    }
  },

  assignComplaint: async (id, assignData) => {
    const { data } = await adminService.assignComplaint(id, assignData);
    // Update local state
    set((state) => ({
      complaints: state.complaints.map((c) =>
        c._id === id ? { ...c, status: 'assigned' } : c
      ),
    }));
    return data;
  },

  // Services
  services: [],
  servicePagination: null,
  servicesLoading: false,

  fetchServices: async (params = {}) => {
    set({ servicesLoading: true });
    try {
      const { data } = await adminService.fetchServices(params);
      set({
        services: data.data.services,
        servicePagination: data.data.pagination,
        servicesLoading: false,
      });
    } catch (error) {
      set({ servicesLoading: false });
      throw error;
    }
  },

  assignService: async (serviceData) => {
    const { data } = await adminService.assignService(serviceData);
    return data;
  },

  updateService: async (id, serviceData) => {
    const { data } = await adminService.updateService(id, serviceData);
    set((state) => ({
      services: state.services.map((s) =>
        s._id === id ? data.data.service : s
      ),
    }));
    return data;
  },

  // Schedule Change Requests
  scheduleRequests: [],
  scheduleRequestsLoading: false,

  fetchScheduleRequests: async () => {
    set({ scheduleRequestsLoading: true });
    try {
      const { data } = await adminService.fetchScheduleRequests();
      set({ scheduleRequests: data.data.requests, scheduleRequestsLoading: false });
    } catch (error) {
      set({ scheduleRequestsLoading: false });
      throw error;
    }
  },

  respondToScheduleRequest: async (serviceId, requestId, responseData) => {
    const { data } = await adminService.respondToScheduleRequest(serviceId, requestId, responseData);
    // Remove from pending list
    set((state) => ({
      scheduleRequests: state.scheduleRequests.filter(
        (r) => !(r.serviceId === serviceId && r.requestId === requestId)
      ),
    }));
    return data;
  },

  // Parts
  parts: [],
  partPagination: null,
  partsLoading: false,

  fetchParts: async (params = {}) => {
    set({ partsLoading: true });
    try {
      const { data } = await adminService.fetchParts(params);
      set({
        parts: data.data.parts,
        partPagination: data.data.pagination,
        partsLoading: false,
      });
    } catch (error) {
      set({ partsLoading: false });
      throw error;
    }
  },

  createPart: async (partData) => {
    const { data } = await adminService.createPart(partData);
    return data;
  },

  updatePart: async (id, partData) => {
    const { data } = await adminService.updatePart(id, partData);
    return data;
  },

  deletePart: async (id) => {
    const { data } = await adminService.deletePart(id);
    set((state) => ({
      parts: state.parts.filter((p) => p._id !== id),
    }));
    return data;
  },

  // Plans
  plans: [],
  plansLoading: false,
  fetchPlans: async () => {
    set({ plansLoading: true });
    try {
      const { data } = await adminService.fetchPlans();
      set({ plans: data.data.plans, plansLoading: false });
    } catch (error) {
      set({ plansLoading: false });
      throw error;
    }
  },
}));

export default useAdminStore;
