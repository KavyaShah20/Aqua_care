const Joi = require('joi');

// ── Employee schemas ──
const createEmployeeSchema = Joi.object({
  name: Joi.string().trim().max(100).required().messages({
    'string.empty': 'Employee name is required',
    'string.max': 'Name cannot exceed 100 characters',
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please provide a valid email',
    'string.empty': 'Email is required',
  }),
  password: Joi.string().min(8).required().messages({
    'string.min': 'Password must be at least 8 characters',
    'string.empty': 'Password is required',
  }),
  phone: Joi.string().trim().max(15).allow('').optional(),
  address: Joi.string().trim().max(500).allow('').optional(),
});

const updateEmployeeSchema = Joi.object({
  name: Joi.string().trim().max(100).optional(),
  email: Joi.string().email().lowercase().trim().optional(),
  phone: Joi.string().trim().max(15).allow('').optional(),
  address: Joi.string().trim().max(500).allow('').optional(),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

// ── Client schemas ──
const createClientSchema = Joi.object({
  name: Joi.string().trim().max(100).required().messages({
    'string.empty': 'Client name is required',
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please provide a valid email',
    'string.empty': 'Email is required',
  }),
  password: Joi.string().min(8).required().messages({
    'string.min': 'Password must be at least 8 characters',
  }),
  phone: Joi.string().trim().max(15).allow('').optional(),
  address: Joi.string().trim().max(500).allow('').optional(),
  roModel: Joi.string().trim().allow('').optional(),
  amcPlan: Joi.string().hex().length(24).optional(),
  amcExpiry: Joi.date().allow(null).optional(),
});

const updateClientSchema = Joi.object({
  name: Joi.string().trim().max(100).optional(),
  email: Joi.string().email().lowercase().trim().optional(),
  phone: Joi.string().trim().max(15).allow('').optional(),
  address: Joi.string().trim().max(500).allow('').optional(),
  roModel: Joi.string().trim().allow('').optional(),
  amcPlan: Joi.string().hex().length(24).allow(null).optional(),
  amcExpiry: Joi.date().optional(),
}).min(1);

// ── Complaint schemas ──
const assignComplaintSchema = Joi.object({
  employeeId: Joi.string().hex().length(24).required().messages({
    'string.empty': 'Employee ID is required',
    'string.hex': 'Invalid employee ID format',
  }),
  scheduledDate: Joi.date().min('now').required().messages({
    'date.min': 'Scheduled date must be in the future',
    'any.required': 'Scheduled date is required',
  }),
  issueDescription: Joi.string().trim().max(1000).allow('').optional(),
});

// ── Service schemas ──
const assignServiceSchema = Joi.object({
  clientId: Joi.string().hex().length(24).required().messages({
    'string.empty': 'Client ID is required',
  }),
  employeeId: Joi.string().hex().length(24).required().messages({
    'string.empty': 'Employee ID is required',
  }),
  scheduledDate: Joi.date().min('now').required().messages({
    'date.min': 'Scheduled date must be in the future',
  }),
  issueDescription: Joi.string().trim().max(1000).allow('').optional(),
});

const updateServiceSchema = Joi.object({
  status: Joi.string().valid('pending', 'assigned', 'in-progress', 'completed').optional(),
  employeeId: Joi.string().hex().length(24).allow(null, '').optional(),
  scheduledDate: Joi.date().optional(),
  issueDescription: Joi.string().trim().max(1000).allow('').optional(),
  workDone: Joi.string().trim().max(1000).allow('').optional(),
  partsUsed: Joi.array().items(
    Joi.object({
      part: Joi.string().hex().length(24).required(),
      quantity: Joi.number().min(1).default(1),
      unitCost: Joi.number().min(0).required(),
    })
  ).optional(),
  totalCost: Joi.number().min(0).optional(),
  paymentCollected: Joi.number().min(0).optional(),
  paymentStatus: Joi.string().valid('unpaid', 'partial', 'paid', 'covered-by-plan').optional(),
  nextServiceDate: Joi.date().allow(null, '').optional(),
});

const updateScheduleDateSchema = Joi.object({
  scheduledDate: Joi.date().min('now').required().messages({
    'date.min': 'Scheduled date must be in the future',
    'any.required': 'Scheduled date is required',
  }),
  adminResponse: Joi.string().trim().max(500).optional(),
});

// ── Part schemas ──
const createPartSchema = Joi.object({
  name: Joi.string().trim().max(200).required().messages({
    'string.empty': 'Part name is required',
  }),
  partNumber: Joi.string().trim().uppercase().required().messages({
    'string.empty': 'Part number is required',
  }),
  unitCost: Joi.number().min(0).required().messages({
    'number.min': 'Unit cost cannot be negative',
    'any.required': 'Unit cost is required',
  }),
  category: Joi.string()
    .valid('filter', 'membrane', 'pump', 'valve', 'tubing', 'electrical', 'other')
    .default('other'),
  description: Joi.string().trim().max(500).allow('').optional(),
});

const updatePartSchema = Joi.object({
  name: Joi.string().trim().max(200).optional(),
  partNumber: Joi.string().trim().uppercase().optional(),
  unitCost: Joi.number().min(0).optional(),
  category: Joi.string()
    .valid('filter', 'membrane', 'pump', 'valve', 'tubing', 'electrical', 'other')
    .optional(),
  description: Joi.string().trim().max(500).allow('').optional(),
}).min(1);

// ── Report schemas ──
const reportQuerySchema = Joi.object({
  startDate: Joi.date().optional(),
  endDate: Joi.date().min(Joi.ref('startDate')).optional(),
  employeeId: Joi.string().hex().length(24).optional(),
  format: Joi.string().valid('pdf', 'excel', 'json').default('json'),
});

module.exports = {
  createEmployeeSchema,
  updateEmployeeSchema,
  createClientSchema,
  updateClientSchema,
  assignComplaintSchema,
  assignServiceSchema,
  updateServiceSchema,
  updateScheduleDateSchema,
  createPartSchema,
  updatePartSchema,
  reportQuerySchema,
};
