const mongoose = require('mongoose');

// Subdocument schema for schedule change requests
const scheduleChangeRequestSchema = new mongoose.Schema(
  {
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requestedDate: {
      type: Date,
      required: [true, 'Requested date is required'],
    },
    reason: {
      type: String,
      required: [true, 'Reason for change is required'],
      trim: true,
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    adminResponse: {
      type: String,
      trim: true,
    },
    respondedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

const serviceSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Client is required'],
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'in-progress', 'completed'],
      default: 'pending',
    },
    scheduledDate: {
      type: Date,
    },
    completedDate: {
      type: Date,
    },
    issueDescription: {
      type: String,
      trim: true,
      maxlength: [1000, 'Issue description cannot exceed 1000 characters'],
    },
    workDone: {
      type: String,
      trim: true,
      maxlength: [1000, 'Work done description cannot exceed 1000 characters'],
    },
    partsUsed: [
      {
        part: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Part',
        },
        quantity: {
          type: Number,
          min: [1, 'Quantity must be at least 1'],
          default: 1,
        },
        unitCost: {
          type: Number,
          min: [0, 'Unit cost cannot be negative'],
        },
      },
    ],
    totalCost: {
      type: Number,
      default: 0,
      min: [0, 'Total cost cannot be negative'],
    },
    paymentCollected: {
      type: Number,
      default: 0,
      min: [0, 'Payment collected cannot be negative'],
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'partial', 'paid', 'covered-by-plan'],
      default: 'unpaid',
    },
    nextServiceDate: {
      type: Date,
    },
    // Schedule change requests (client or employee can request, admin approves)
    scheduleChangeRequests: [scheduleChangeRequestSchema],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: feedback for this service
serviceSchema.virtual('feedback', {
  ref: 'Feedback',
  localField: '_id',
  foreignField: 'service',
  justOne: true,
});

// Virtual: receipt for this service
serviceSchema.virtual('receipt', {
  ref: 'Receipt',
  localField: '_id',
  foreignField: 'service',
  justOne: true,
});

// Indexes for query performance
serviceSchema.index({ client: 1 });
serviceSchema.index({ employee: 1 });
serviceSchema.index({ status: 1 });
serviceSchema.index({ scheduledDate: 1 });
serviceSchema.index({ paymentStatus: 1 });
serviceSchema.index({ createdAt: -1 });

const Service = mongoose.model('Service', serviceSchema);

module.exports = Service;
