const User = require('../models/User');
const Service = require('../models/Service');
const Complaint = require('../models/Complaint');
const Feedback = require('../models/Feedback');
const Part = require('../models/Part');
const Notification = require('../models/Notification');
const Receipt = require('../models/Receipt');
const { generatePDFReport } = require('../utils/pdf.util');
const { generateExcelReport } = require('../utils/excel.util');
const { sendScheduleChangeEmail } = require('../utils/email.util');

// ═══════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════

/**
 * @desc    Get admin dashboard analytics
 * @route   GET /api/admin/dashboard
 * @access  Admin
 */
const getDashboard = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Run all aggregations in parallel
    const [
      totalClients,
      totalEmployees,
      pendingServices,
      openComplaints,
      monthlyRevenueAgg,
      avgRatingAgg,
      servicesByStatus,
      monthlyRevenueTrend,
      recentServices,
      pendingScheduleChanges,
    ] = await Promise.all([
      User.countDocuments({ role: 'client', isActive: true }),
      User.countDocuments({ role: 'employee', isActive: true }),
      Service.countDocuments({ status: { $in: ['pending', 'assigned'] } }),
      Complaint.countDocuments({ status: 'open' }),
      Service.aggregate([
        {
          $match: {
            completedDate: { $gte: startOfMonth },
            paymentStatus: { $in: ['partial', 'paid'] },
          },
        },
        { $group: { _id: null, total: { $sum: '$paymentCollected' } } },
      ]),
      Feedback.aggregate([
        { $group: { _id: null, avg: { $avg: '$rating' } } },
      ]),
      Service.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Service.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(now.getFullYear(), now.getMonth() - 5, 1),
            },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            revenue: { $sum: '$paymentCollected' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Service.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('client', 'name email')
        .populate('employee', 'name')
        .lean(),
      // Count pending schedule change requests across all services
      Service.aggregate([
        { $unwind: '$scheduleChangeRequests' },
        { $match: { 'scheduleChangeRequests.status': 'pending' } },
        { $count: 'total' },
      ]),
    ]);

    const monthlyRevenue = monthlyRevenueAgg[0]?.total || 0;
    const averageRating = avgRatingAgg[0]?.avg
      ? Math.round(avgRatingAgg[0].avg * 10) / 10
      : 0;

    // Format services by status for chart
    const statusMap = { pending: 0, assigned: 0, 'in-progress': 0, completed: 0 };
    servicesByStatus.forEach((s) => {
      statusMap[s._id] = s.count;
    });

    // Format monthly trend for chart
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const revenueTrend = monthlyRevenueTrend.map((item) => ({
      month: months[item._id.month - 1],
      revenue: item.revenue,
      services: item.count,
    }));

    res.status(200).json({
      status: 'success',
      data: {
        stats: {
          totalClients,
          totalEmployees,
          pendingServices,
          openComplaints,
          monthlyRevenue,
          averageRating,
          pendingScheduleChanges: pendingScheduleChanges[0]?.total || 0,
        },
        charts: {
          servicesByStatus: statusMap,
          revenueTrend,
        },
        recentServices,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to load dashboard',
    });
  }
};

// ═══════════════════════════════════════════════════
//  EMPLOYEE CRUD
// ═══════════════════════════════════════════════════

const getEmployees = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;
    const query = { role: 'employee' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [employees, total] = await Promise.all([
      User.find(query)
        .select('-password -refreshToken -resetPasswordToken -resetPasswordExpiry -loginAttempts -lockUntil')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      User.countDocuments(query),
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        employees,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to fetch employees' });
  }
};

const createEmployee = async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ status: 'error', message: 'Email already in use' });
    }

    const employee = await User.create({
      name,
      email,
      password,
      phone,
      address,
      role: 'employee',
    });

    res.status(201).json({
      status: 'success',
      message: 'Employee created successfully',
      data: {
        employee: {
          id: employee._id,
          name: employee.name,
          email: employee.email,
          phone: employee.phone,
          role: employee.role,
          isActive: employee.isActive,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to create employee' });
  }
};

const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const employee = await User.findOne({ _id: id, role: 'employee' });
    if (!employee) {
      return res.status(404).json({ status: 'error', message: 'Employee not found' });
    }

    // Check email uniqueness if changing email
    if (updates.email && updates.email !== employee.email) {
      const emailExists = await User.findOne({ email: updates.email });
      if (emailExists) {
        return res.status(409).json({ status: 'error', message: 'Email already in use' });
      }
    }

    Object.assign(employee, updates);
    await employee.save();

    res.status(200).json({
      status: 'success',
      message: 'Employee updated successfully',
      data: { employee },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to update employee' });
  }
};

const toggleEmployeeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const employee = await User.findOne({ _id: id, role: 'employee' });
    if (!employee) {
      return res.status(404).json({ status: 'error', message: 'Employee not found' });
    }

    employee.isActive = !employee.isActive;
    await employee.save({ validateBeforeSave: false });

    res.status(200).json({
      status: 'success',
      message: `Employee ${employee.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { employee },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to toggle status' });
  }
};

// ═══════════════════════════════════════════════════
//  CLIENT CRUD
// ═══════════════════════════════════════════════════

const getClients = async (req, res) => {
  try {
    const { search, status, amcStatus, page = 1, limit = 10 } = req.query;
    const query = { role: 'client' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;
    if (amcStatus === 'active') query.amcExpiry = { $gte: new Date() };
    if (amcStatus === 'expired') query.amcExpiry = { $lt: new Date() };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [clients, total] = await Promise.all([
      User.find(query)
        .select('-password -refreshToken -resetPasswordToken -resetPasswordExpiry -loginAttempts -lockUntil')
        .populate('amcPlan', 'name price durationMonths')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      User.countDocuments(query),
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        clients,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to fetch clients' });
  }
};

const createClient = async (req, res) => {
  try {
    const { name, email, password, phone, address, roModel, amcPlan } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ status: 'error', message: 'Email already in use' });
    }

    const clientData = { name, email, password, phone, address, roModel, role: 'client' };
    if (amcPlan) {
      clientData.amcPlan = amcPlan;
    }

    const client = await User.create(clientData);

    res.status(201).json({
      status: 'success',
      message: 'Client created successfully',
      data: { client: { id: client._id, name: client.name, email: client.email, role: client.role } },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to create client' });
  }
};

const updateClient = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const client = await User.findOne({ _id: id, role: 'client' });
    if (!client) {
      return res.status(404).json({ status: 'error', message: 'Client not found' });
    }

    if (updates.email && updates.email !== client.email) {
      const emailExists = await User.findOne({ email: updates.email });
      if (emailExists) {
        return res.status(409).json({ status: 'error', message: 'Email already in use' });
      }
    }

    Object.assign(client, updates);
    await client.save();

    res.status(200).json({
      status: 'success',
      message: 'Client updated successfully',
      data: { client },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to update client' });
  }
};

const toggleClientStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const client = await User.findOne({ _id: id, role: 'client' });
    if (!client) {
      return res.status(404).json({ status: 'error', message: 'Client not found' });
    }

    client.isActive = !client.isActive;
    await client.save({ validateBeforeSave: false });

    res.status(200).json({
      status: 'success',
      message: `Client ${client.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { client },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to toggle status' });
  }
};

// ═══════════════════════════════════════════════════
//  COMPLAINT MANAGEMENT
// ═══════════════════════════════════════════════════

const getComplaints = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = {};
    if (status) query.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [complaints, total] = await Promise.all([
      Complaint.find(query)
        .populate('client', 'name email phone')
        .populate({
          path: 'assignedService',
          select: 'status employee scheduledDate',
          populate: { path: 'employee', select: 'name' },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Complaint.countDocuments(query),
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        complaints,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to fetch complaints' });
  }
};

const assignComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { employeeId, scheduledDate, issueDescription } = req.body;

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({ status: 'error', message: 'Complaint not found' });
    }
    if (complaint.status !== 'open') {
      return res.status(400).json({ status: 'error', message: 'Complaint is already assigned or resolved' });
    }

    const employee = await User.findOne({ _id: employeeId, role: 'employee', isActive: true });
    if (!employee) {
      return res.status(404).json({ status: 'error', message: 'Active employee not found' });
    }

    // Create a service record from the complaint
    const service = await Service.create({
      client: complaint.client,
      employee: employeeId,
      assignedBy: req.user._id,
      status: 'assigned',
      scheduledDate,
      issueDescription: issueDescription || complaint.issueDetails,
    });

    // Update complaint
    complaint.status = 'assigned';
    complaint.assignedService = service._id;
    await complaint.save();

    // Create notifications for employee and client
    await Notification.insertMany([
      {
        user: employeeId,
        title: 'New Service Assigned',
        message: `You have been assigned a new service for complaint #${complaint._id.toString().slice(-6)}`,
        type: 'service',
        link: `/employee/services/${service._id}`,
      },
      {
        user: complaint.client,
        title: 'Complaint Update',
        message: 'Your complaint has been assigned to a technician. Service has been scheduled.',
        type: 'complaint',
        link: `/client/services`,
      },
    ]);

    res.status(200).json({
      status: 'success',
      message: 'Complaint assigned and service created',
      data: { complaint, service },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to assign complaint' });
  }
};

// ═══════════════════════════════════════════════════
//  SERVICE MANAGEMENT
// ═══════════════════════════════════════════════════

const getServices = async (req, res) => {
  try {
    const { status, employeeId, startDate, endDate, page = 1, limit = 10 } = req.query;
    const query = {};

    if (status) query.status = status;
    if (employeeId) query.employee = employeeId;
    if (startDate || endDate) {
      query.scheduledDate = {};
      if (startDate) query.scheduledDate.$gte = new Date(startDate);
      if (endDate) query.scheduledDate.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [services, total] = await Promise.all([
      Service.find(query)
        .populate({
          path: 'client',
          select: 'name email phone roModel amcPlan amcExpiry',
          populate: { path: 'amcPlan', select: 'name price durationMonths serviceFrequencyDays' }
        })
        .populate('employee', 'name email phone')
        .populate('assignedBy', 'name')
        .populate('partsUsed.part', 'name partNumber unitCost')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Service.countDocuments(query),
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        services,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to fetch services' });
  }
};

const assignService = async (req, res) => {
  try {
    const { clientId, employeeId, scheduledDate, issueDescription } = req.body;

    // Validate client and employee exist
    const [client, employee] = await Promise.all([
      User.findOne({ _id: clientId, role: 'client', isActive: true }),
      User.findOne({ _id: employeeId, role: 'employee', isActive: true }),
    ]);

    if (!client) return res.status(404).json({ status: 'error', message: 'Active client not found' });
    if (!employee) return res.status(404).json({ status: 'error', message: 'Active employee not found' });

    const service = await Service.create({
      client: clientId,
      employee: employeeId,
      assignedBy: req.user._id,
      status: 'assigned',
      scheduledDate,
      issueDescription,
    });

    // Notify both parties
    await Notification.insertMany([
      {
        user: employeeId,
        title: 'New Service Assigned',
        message: `Service scheduled for ${new Date(scheduledDate).toLocaleDateString()} for client ${client.name}`,
        type: 'service',
        link: `/employee/services/${service._id}`,
      },
      {
        user: clientId,
        title: 'Service Scheduled',
        message: `Your service has been scheduled for ${new Date(scheduledDate).toLocaleDateString()}`,
        type: 'service',
        link: `/client/services`,
      },
    ]);

    const populated = await Service.findById(service._id)
      .populate('client', 'name email')
      .populate('employee', 'name email')
      .lean();

    res.status(201).json({
      status: 'success',
      message: 'Service assigned successfully',
      data: { service: populated },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to assign service' });
  }
};

const updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      status,
      employeeId,
      scheduledDate,
      issueDescription,
      workDone,
      partsUsed,
      totalCost,
      paymentCollected,
      paymentStatus,
      nextServiceDate,
    } = req.body;

    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({ status: 'error', message: 'Service not found' });
    }

    if (status) service.status = status;
    if (employeeId !== undefined) {
      service.employee = employeeId || null;
    }
    if (scheduledDate) service.scheduledDate = scheduledDate;
    if (issueDescription !== undefined) service.issueDescription = issueDescription;
    if (workDone !== undefined) service.workDone = workDone;
    if (partsUsed !== undefined) service.partsUsed = partsUsed;
    if (totalCost !== undefined) service.totalCost = totalCost;
    if (paymentCollected !== undefined) service.paymentCollected = paymentCollected;
    if (paymentStatus !== undefined) service.paymentStatus = paymentStatus;
    if (nextServiceDate !== undefined) service.nextServiceDate = nextServiceDate || null;

    if (status === 'completed') {
      service.completedDate = service.completedDate || new Date();
      
      // Also automatically resolve any associated complaint
      const complaint = await Complaint.findOne({ assignedService: id });
      if (complaint && complaint.status !== 'resolved') {
        complaint.status = 'resolved';
        await complaint.save();
        
        // Notify client about complaint resolution
        await Notification.create({
          user: service.client,
          title: 'Complaint Resolved',
          message: `Your complaint #${complaint._id.toString().slice(-6)} has been marked as resolved.`,
          type: 'complaint',
          link: '/client/services',
        });
      }
    }

    await service.save();

    const populated = await Service.findById(id)
      .populate({
        path: 'client',
        select: 'name email phone roModel amcPlan amcExpiry',
        populate: { path: 'amcPlan', select: 'name price durationMonths serviceFrequencyDays' }
      })
      .populate('employee', 'name email phone')
      .populate('assignedBy', 'name')
      .populate('partsUsed.part', 'name partNumber unitCost')
      .lean();

    res.status(200).json({
      status: 'success',
      message: 'Service updated successfully',
      data: { service: populated },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to update service' });
  }
};

// ═══════════════════════════════════════════════════
//  SCHEDULE CHANGE REQUESTS
// ═══════════════════════════════════════════════════

/**
 * @desc    Get all pending schedule change requests
 * @route   GET /api/admin/schedule-requests
 * @access  Admin
 */
const getScheduleChangeRequests = async (req, res) => {
  try {
    const services = await Service.find({
      'scheduleChangeRequests.status': 'pending',
    })
      .populate('client', 'name email')
      .populate('employee', 'name email')
      .populate('scheduleChangeRequests.requestedBy', 'name email role')
      .lean();

    // Flatten into a list of pending requests
    const requests = [];
    services.forEach((svc) => {
      svc.scheduleChangeRequests
        .filter((r) => r.status === 'pending')
        .forEach((r) => {
          requests.push({
            serviceId: svc._id,
            requestId: r._id,
            currentScheduledDate: svc.scheduledDate,
            requestedDate: r.requestedDate,
            reason: r.reason,
            requestedBy: r.requestedBy,
            client: svc.client,
            employee: svc.employee,
            serviceStatus: svc.status,
            createdAt: r.createdAt,
          });
        });
    });

    // Sort by creation date descending
    requests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json({
      status: 'success',
      data: { requests },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to fetch schedule change requests' });
  }
};

/**
 * @desc    Approve or reject a schedule change request
 * @route   PATCH /api/admin/schedule-requests/:serviceId/:requestId
 * @access  Admin
 */
const respondToScheduleChange = async (req, res) => {
  try {
    const { serviceId, requestId } = req.params;
    const { action, adminResponse } = req.body; // action: 'approved' or 'rejected'

    if (!['approved', 'rejected'].includes(action)) {
      return res.status(400).json({ status: 'error', message: 'Action must be approved or rejected' });
    }

    const service = await Service.findById(serviceId)
      .populate('client', 'name email')
      .populate('employee', 'name email');

    if (!service) {
      return res.status(404).json({ status: 'error', message: 'Service not found' });
    }

    const request = service.scheduleChangeRequests.id(requestId);
    if (!request) {
      return res.status(404).json({ status: 'error', message: 'Schedule change request not found' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ status: 'error', message: 'Request has already been processed' });
    }

    // Update request status
    request.status = action;
    request.adminResponse = adminResponse || '';
    request.respondedAt = new Date();

    // If approved, update the scheduled date
    const oldDate = service.scheduledDate;
    if (action === 'approved') {
      service.scheduledDate = request.requestedDate;
    }

    await service.save();

    // Notify both client and employee
    const statusText = action === 'approved' ? 'approved' : 'rejected';
    const notificationRecipients = [];

    if (service.client) {
      notificationRecipients.push({
        user: service.client._id,
        title: `Schedule Change ${statusText.charAt(0).toUpperCase() + statusText.slice(1)}`,
        message: action === 'approved'
          ? `Your schedule change request has been approved. New date: ${new Date(request.requestedDate).toLocaleDateString()}`
          : `Your schedule change request has been rejected.${adminResponse ? ` Reason: ${adminResponse}` : ''}`,
        type: 'schedule-change',
        link: '/client/services',
      });
    }

    if (service.employee) {
      notificationRecipients.push({
        user: service.employee._id,
        title: `Schedule Change ${statusText.charAt(0).toUpperCase() + statusText.slice(1)}`,
        message: action === 'approved'
          ? `Service schedule has been changed. New date: ${new Date(request.requestedDate).toLocaleDateString()}`
          : `Schedule change request was rejected.${adminResponse ? ` Reason: ${adminResponse}` : ''}`,
        type: 'schedule-change',
        link: `/employee/services/${serviceId}`,
      });
    }

    if (notificationRecipients.length > 0) {
      await Notification.insertMany(notificationRecipients);
    }

    // Send emails to both parties
    try {
      const emailRecipients = [];
      if (service.client?.email) emailRecipients.push(service.client.email);
      if (service.employee?.email) emailRecipients.push(service.employee.email);

      for (const email of emailRecipients) {
        await sendScheduleChangeEmail(email, {
          action: statusText,
          oldDate,
          newDate: request.requestedDate,
          adminResponse,
          serviceName: `Service #${serviceId.toString().slice(-6)}`,
        });
      }
    } catch (emailErr) {
      // Don't fail the request if email sending fails
      console.error('Failed to send schedule change email:', emailErr.message);
    }

    res.status(200).json({
      status: 'success',
      message: `Schedule change request ${statusText}`,
      data: { service },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to process schedule change request' });
  }
};

// ═══════════════════════════════════════════════════
//  PARTS CRUD
// ═══════════════════════════════════════════════════

const getParts = async (req, res) => {
  try {
    const { search, category, page = 1, limit = 20 } = req.query;
    const query = { isActive: true };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { partNumber: { $regex: search, $options: 'i' } },
      ];
    }
    if (category) query.category = category;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [parts, total] = await Promise.all([
      Part.find(query).sort({ name: 1 }).skip(skip).limit(parseInt(limit)).lean(),
      Part.countDocuments(query),
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        parts,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to fetch parts' });
  }
};

const createPart = async (req, res) => {
  try {
    const part = await Part.create(req.body);
    res.status(201).json({ status: 'success', message: 'Part created', data: { part } });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ status: 'error', message: 'Part number already exists' });
    }
    res.status(500).json({ status: 'error', message: error.message || 'Failed to create part' });
  }
};

const updatePart = async (req, res) => {
  try {
    const part = await Part.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!part) return res.status(404).json({ status: 'error', message: 'Part not found' });

    res.status(200).json({ status: 'success', message: 'Part updated', data: { part } });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ status: 'error', message: 'Part number already exists' });
    }
    res.status(500).json({ status: 'error', message: error.message || 'Failed to update part' });
  }
};

const deletePart = async (req, res) => {
  try {
    // Soft delete
    const part = await Part.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!part) return res.status(404).json({ status: 'error', message: 'Part not found' });

    res.status(200).json({ status: 'success', message: 'Part deleted' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to delete part' });
  }
};

// ═══════════════════════════════════════════════════
//  REPORTS
// ═══════════════════════════════════════════════════

const getReport = async (req, res) => {
  try {
    const { type } = req.params; // 'services', 'payments', 'feedback'
    const { startDate, endDate, employeeId, format = 'json' } = req.query;

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    let data;

    switch (type) {
      case 'services': {
        const query = {};
        if (Object.keys(dateFilter).length) query.scheduledDate = dateFilter;
        if (employeeId) query.employee = employeeId;

        data = await Service.find(query)
          .populate('client', 'name email phone')
          .populate('employee', 'name email')
          .populate('partsUsed.part', 'name partNumber unitCost')
          .sort({ scheduledDate: -1 })
          .lean();
        break;
      }
      case 'payments': {
        const query = { paymentStatus: { $in: ['partial', 'paid'] } };
        if (Object.keys(dateFilter).length) query.completedDate = dateFilter;
        if (employeeId) query.employee = employeeId;

        data = await Service.find(query)
          .populate('client', 'name email')
          .populate('employee', 'name')
          .select('client employee totalCost paymentCollected paymentStatus completedDate')
          .sort({ completedDate: -1 })
          .lean();
        break;
      }
      case 'feedback': {
        const query = {};
        if (Object.keys(dateFilter).length) query.createdAt = dateFilter;

        data = await Feedback.find(query)
          .populate('client', 'name email')
          .populate({
            path: 'service',
            select: 'employee scheduledDate',
            populate: { path: 'employee', select: 'name' },
          })
          .sort({ createdAt: -1 })
          .lean();

        if (employeeId) {
          data = data.filter(
            (f) => f.service?.employee?._id?.toString() === employeeId
          );
        }
        break;
      }
      default:
        return res.status(400).json({ status: 'error', message: 'Invalid report type. Use: services, payments, feedback' });
    }

    // Return based on format
    if (format === 'pdf') {
      const pdfBuffer = await generatePDFReport(type, data, { startDate, endDate });
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename=aquacare-${type}-report.pdf`,
      });
      return res.send(pdfBuffer);
    }

    if (format === 'excel') {
      const excelBuffer = await generateExcelReport(type, data, { startDate, endDate });
      res.set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename=aquacare-${type}-report.xlsx`,
      });
      return res.send(excelBuffer);
    }

    // Default: JSON
    res.status(200).json({
      status: 'success',
      data: { report: data, count: data.length },
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message || 'Failed to generate report' });
  }
};

module.exports = {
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
};
