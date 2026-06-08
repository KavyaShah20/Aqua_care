const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Client is required'],
    },
    issueDetails: {
      type: String,
      required: [true, 'Issue details are required'],
      trim: true,
      maxlength: [2000, 'Issue details cannot exceed 2000 characters'],
    },
    status: {
      type: String,
      enum: ['open', 'assigned', 'resolved'],
      default: 'open',
    },
    assignedService: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
    },
    // Optional image attachment path
    attachment: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
complaintSchema.index({ client: 1 });
complaintSchema.index({ status: 1 });
complaintSchema.index({ createdAt: -1 });

const Complaint = mongoose.model('Complaint', complaintSchema);

module.exports = Complaint;
