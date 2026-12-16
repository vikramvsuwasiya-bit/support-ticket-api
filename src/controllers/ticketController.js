const Ticket = require('../models/Ticket');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const statuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];
const transitions = {
  OPEN: 'IN_PROGRESS',
  IN_PROGRESS: 'RESOLVED'
};

const createTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.create({
    ownerId: req.user._id,
    title: req.body.title.trim(),
    description: req.body.description.trim()
  });
  res.status(201).json({ ticket });
});

const listTickets = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);

  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'page must be at least 1 and limit must be between 1 and 100');
  }
  if (status && !statuses.includes(status)) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'status must be OPEN, IN_PROGRESS, or RESOLVED');
  }

  const filter = status ? { status } : {};
  if (req.user.role !== 'admin') filter.ownerId = req.user._id;

  const [items, total] = await Promise.all([
    Ticket.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Ticket.countDocuments(filter)
  ]);
  res.json({ tickets: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

const getTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket || (req.user.role !== 'admin' && !ticket.ownerId.equals(req.user._id))) {
    throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket not found');
  }
  res.json({ ticket });
});

const updateStatus = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket not found');
  if (transitions[ticket.status] !== req.body.status) {
    throw new ApiError(409, 'INVALID_STATUS_TRANSITION', `Cannot move a ticket from ${ticket.status} to ${req.body.status}`);
  }

  ticket.status = req.body.status;
  await ticket.save();
  res.json({ ticket });
});

module.exports = { createTicket, listTickets, getTicket, updateStatus };
