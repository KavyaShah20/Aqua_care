const mongoose = require('mongoose');

const partSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Part name is required'],
      trim: true,
      maxlength: [200, 'Part name cannot exceed 200 characters'],
    },
    partNumber: {
      type: String,
      required: [true, 'Part number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    unitCost: {
      type: Number,
      required: [true, 'Unit cost is required'],
      min: [0, 'Unit cost cannot be negative'],
    },
    category: {
      type: String,
      trim: true,
      enum: ['filter', 'membrane', 'pump', 'valve', 'tubing', 'electrical', 'other'],
      default: 'other',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
partSchema.index({ category: 1 });
partSchema.index({ isActive: 1 });

const Part = mongoose.model('Part', partSchema);

module.exports = Part;
