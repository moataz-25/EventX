const express = require('express');
const router = express.Router();
const { bookTicket, getMyTickets, cancelTicket } = require('../controllers/ticketController');
const { verifyToken } = require('../middleware/authMiddleware');

// Book a ticket (logged-in users only)
router.post('/book', verifyToken, bookTicket);

// Get logged-in user's tickets
router.get('/my', verifyToken, getMyTickets);

// Cancel a ticket (user or admin)
router.put('/:id/cancel', verifyToken, cancelTicket);

module.exports = router;