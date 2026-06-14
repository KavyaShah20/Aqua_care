const express = require('express');
const router = express.Router();

const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');

const {
  createEmployeeSchema,
  updateEmployeeSchema,
  createClientSchema,
  updateClientSchema,
  assignComplaintSchema,
  assignServiceSchema,
  updateServiceSchema,
  createPartSchema,
  updatePartSchema,
} = require('../validators/admin.validator');

const {
  getDashboard,
  getEmployees,
  createEmployee,
  updateEmployee,
  toggleEmployeeStatus,
  getClients,
  createClient,
  updateClient,
  toggleClientStatus,
  getComplaints,
  assignComplaint,
  getServices,
  assignService,
  updateService,
  getScheduleChangeRequests,
  respondToScheduleChange,
  getParts,
  createPart,
  updatePart,
  deletePart,
  getReport,
} = require('../controllers/admin.controller');

// All admin routes require auth + admin role
router.use(protect, authorize('admin'));

// Dashboard
router.get('/dashboard', getDashboard);

// Employee CRUD
router.get('/employees', getEmployees);
router.post('/employees', validate(createEmployeeSchema), createEmployee);
router.put('/employees/:id', validate(updateEmployeeSchema), updateEmployee);
router.patch('/employees/:id/toggle-status', toggleEmployeeStatus);

// Client CRUD
router.get('/clients', getClients);
router.post('/clients', validate(createClientSchema), createClient);
router.put('/clients/:id', validate(updateClientSchema), updateClient);
router.patch('/clients/:id/toggle-status', toggleClientStatus);

// Complaints
router.get('/complaints', getComplaints);
router.patch('/complaints/:id/assign', validate(assignComplaintSchema), assignComplaint);

// Services
router.get('/services', getServices);
router.post('/services/assign', validate(assignServiceSchema), assignService);
router.put('/services/:id', validate(updateServiceSchema), updateService);

// Schedule Change Requests
router.get('/schedule-requests', getScheduleChangeRequests);
router.patch('/schedule-requests/:serviceId/:requestId', respondToScheduleChange);

// Parts
router.get('/parts', getParts);
router.post('/parts', validate(createPartSchema), createPart);
router.put('/parts/:id', validate(updatePartSchema), updatePart);
router.delete('/parts/:id', deletePart);

// Reports
router.get('/reports/:type', getReport);

module.exports = router;
