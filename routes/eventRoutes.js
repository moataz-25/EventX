const express = require('express');
const router = express.Router();
const {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');

const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Public Routes
router.get('/', getAllEvents);
router.get('/:id', getEventById);

// Admin Protected Routes
router.post('/', verifyToken, requireRole('admin'), createEvent);
router.put('/:id', verifyToken, requireRole('admin'), updateEvent);
router.delete('/:id', verifyToken, requireRole('admin'), deleteEvent);

module.exports = router;