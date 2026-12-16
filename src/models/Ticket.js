const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    status: { type: String, enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED'], default: 'OPEN', index: true }
  },
  { timestamps: true }
);

ticketSchema.index({ ownerId: 1, createdAt: -1 });

module.exports = mongoose.model('Ticket', ticketSchema);
