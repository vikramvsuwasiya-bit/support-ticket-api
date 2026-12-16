const express = require('express');
const { createTicket, listTickets, getTicket, updateStatus } = require('../controllers/ticketController');
const { authenticate, allowRoles } = require('../middleware/auth');
const { validateTicket, validateStatus } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);
router.post('/', validateTicket, createTicket);
router.get('/', listTickets);
router.get('/:id', getTicket);
router.patch('/:id/status', allowRoles('admin'), validateStatus, updateStatus);

module.exports = router;
